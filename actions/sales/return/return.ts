'use server';

import { prisma } from "@/lib/prisma"
import { Prisma, ProductType, ReturnHistory, SalesEntry } from "@/prisma/generated/client"

export async function addReturnAndroid(id: string): Promise<ReturnHistory | null> {
    if (!id) return null;
    return prisma.$transaction(async (tx) => {
        const stock = await tx.stockAndroid.findUnique({ where: { id } })
        if (!stock) throw new Error("Product not found")
        if (!stock.sold) throw new Error("Product is not sold")

        // Return history records each sale/return cycle, so an earlier return
        // must not prevent the same phone from being returned after resale.
        // The conditional update also prevents two simultaneous return requests.
        const updated = await tx.stockAndroid.updateMany({
            where: { id, sold: true },
            data: { sold: false },
        })
        if (updated.count !== 1) throw new Error("Product is not sold")

        return tx.returnHistory.create({ data: { productTypeId: stock.productTypeId, stockId: stock.id } })
    })
}

interface ReturnHistoryData extends ReturnHistory {
    sale?: SalesEntry
    productType: ProductType
    stock?: Prisma.StockAndroidGetPayload<{ include: { brand: true; model: true } }>
        | Prisma.StockButtonGetPayload<{ include: { brand: true; model: true } }>
        | Prisma.StockAccessoriesGetPayload<{ include: { brand: true; model: true } }>
}

export async function getReturns({ take = 10, skip = 0, stockIds }: { take?: number; skip?: number; stockIds?: string[] }): Promise<ReturnHistoryData[]> {
    try {
        const returns = await prisma.returnHistory.findMany({
            take, skip,
            ...(stockIds ? { where: { stockId: { in: stockIds } } } : {}),
            orderBy: { createdAt: "desc" }, include: { productType: true }
        })
        return Promise.all(returns.map(async (item) => {
            const sale = item.salesId ? await prisma.salesEntry.findUnique({ where: { id: item.salesId } }) : undefined
            const include = { brand: true, model: true } as const
            const stock = await prisma.stockAndroid.findUnique({ where: { id: item.stockId }, include })
                ?? await prisma.stockButton.findUnique({ where: { id: item.stockId }, include })
                ?? await prisma.stockAccessories.findUnique({ where: { id: item.stockId }, include })
            return { ...item, sale: sale || undefined, stock: stock || undefined }
        }))
    } catch (error) {
        console.error(error)
        return []
    }
}

export async function getReturnsPage({ page = 1, pageSize = 10, search = "" }: { page?: number; pageSize?: number; search?: string }) {
    const safePageSize = Math.max(1, Math.floor(pageSize) || 10)
    const requestedPage = Math.max(1, Math.floor(page) || 1)
    const term = search.trim()
    let stockIds: string[] | undefined

    if (term) {
        const matchingIds = new Set<string>()
        // A stock ID can still identify a return if its stock record has since been removed.
        if (/^[a-f\d]{24}$/i.test(term)) matchingIds.add(term)

        const [android, buttons, accessories] = await Promise.all([
            prisma.stockAndroid.findMany({
                where: { OR: [{ name: { contains: term } }, { IMEI: term }] },
                select: { id: true },
            }),
            prisma.stockButton.findMany({ where: { name: { contains: term } }, select: { id: true } }),
            prisma.stockAccessories.findMany({ where: { name: { contains: term } }, select: { id: true } }),
        ])
        for (const stock of [...android, ...buttons, ...accessories]) matchingIds.add(stock.id)
        stockIds = Array.from(matchingIds)
    }

    const where = stockIds ? { stockId: { in: stockIds } } : undefined
    const totalRows = await prisma.returnHistory.count({ where })
    const totalPages = Math.max(1, Math.ceil(totalRows / safePageSize))
    const currentPage = Math.min(requestedPage, totalPages)
    const returns = await getReturns({ take: safePageSize, skip: (currentPage - 1) * safePageSize, stockIds })

    return { returns, page: currentPage, pageSize: safePageSize, totalPages, totalRows }
}

export async function migrateReturns() {
    try {
        const sales = await prisma.salesEntry.findMany({ include: { salesItems: true } })
        const returns = await prisma.returnHistory.findMany()
        let migrated = 0
        for (const returnItem of returns) {
            const sale = sales.find((candidate) => {
                if (candidate.salesItems.some((item) => item.stockId === returnItem.stockId)) return true
                return Array.isArray(candidate.entity) && candidate.entity.some((entity) =>
                    entity !== null && typeof entity === "object" && !Array.isArray(entity) &&
                    "stockId" in entity && entity.stockId === returnItem.stockId
                )
            })
            if (sale && !returnItem.salesId) {
                await prisma.returnHistory.update({ where: { id: returnItem.id }, data: { salesId: sale.id } })
                migrated++
            }
        }
        return migrated
    } catch (error) {
        console.error(error)
        throw error
    }
}

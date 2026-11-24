'use server'

import { getReturnsPage } from "@/actions/sales/return/return"
import Link from "next/link"

async function SalesReturnTable({ page = 1, search = "" }) {
    const { returns, page: currentPage, totalPages, totalRows } = await getReturnsPage({ page, pageSize: 10, search })
    const pageHref = (nextPage) => {
        const params = new URLSearchParams()
        if (search) params.set("search", search)
        params.set("page", String(nextPage))
        return `/sales/return?${params.toString()}`
    }

    return (
        <div className="w-full overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
            <form action="/sales/return" method="get" className="flex flex-wrap items-center gap-2 border-b border-gray-100 p-4">
                <input
                    type="search"
                    name="search"
                    defaultValue={search}
                    placeholder="Search stock ID, IMEI, or product name"
                    aria-label="Search sales returns"
                    className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800">Search</button>
                {search && <Link href="/sales/return" className="rounded-lg border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">Clear</Link>}
            </form>
            <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-blue-50 text-blue-700 uppercase text-xs tracking-wide">
                    <tr>
                        <th className="px-6 py-4">Stock ID</th>
                        <th className="px-6 py-4">Product Type</th>
                        <th className="px-6 py-4">Product</th>
                        <th className="px-6 py-4">Details</th>
                        <th className="px-6 py-4">Price</th>
                        <th className="px-6 py-4">Created At</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {returns?.map((item) => (
                        <tr key={item?.id} className="hover:bg-blue-50/40 transition-colors">
                            <td className="px-6 py-4 text-gray-600">
                                <Link
                                    className="text-blue-700 hover:underline"
                                    href={`/sales/table?stockId=${encodeURIComponent(item.stockId)}`}
                                >
                                    {item.stockId}
                                </Link>
                            </td>
                            <td className="px-6 py-4">
                                <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                                    {item?.productType?.type}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-gray-700">
                                {item?.stock ? `${item.stock.brand?.brandName ?? ""} ${item.stock.model?.model ?? ""}`.trim() || "Product unavailable" : "Product unavailable"}
                            </td>
                            <td className="px-6 py-4 text-gray-600">
                                {item?.stock ? (
                                    <div>
                                        <div>{item.stock.name}</div>
                                        {"IMEI" in item.stock && <div className="text-xs text-gray-500">IMEI: {item.stock.IMEI}</div>}
                                        {"color" in item.stock && item.stock.color && <div className="text-xs text-gray-500">Color: {item.stock.color}</div>}
                                        {"ram" in item.stock && (item.stock.ram || item.stock.rom) && <div className="text-xs text-gray-500">RAM/ROM: {item.stock.ram || "-"}/{item.stock.rom || "-"}</div>}
                                    </div>
                                ) : "-"}
                            </td>
                            <td className="px-6 py-4 text-gray-600">{typeof item?.stock?.sellingPrice === "number" ? `৳${item.stock.sellingPrice.toLocaleString()}` : "-"}</td>
                            <td className="px-6 py-4 text-gray-500">
                                {item?.createdAt ? new Date(item.createdAt).toLocaleDateString() : "-"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {totalRows === 0 ? (
                <div className="py-10 text-center text-gray-500 text-sm">No return records found.</div>
            ) : (
                <nav aria-label="Sales return pages" className="flex items-center justify-between gap-4 border-t border-gray-100 px-6 py-4 text-sm">
                    <span className="text-gray-500">Page {currentPage} of {totalPages} · {totalRows} returns</span>
                    <div className="flex gap-2">
                        <Link
                            aria-disabled={currentPage <= 1}
                            className={`rounded-lg border px-3 py-2 ${currentPage <= 1 ? "pointer-events-none text-gray-400" : "text-blue-700 hover:bg-blue-50"}`}
                            href={pageHref(Math.max(1, currentPage - 1))}
                        >Previous</Link>
                        <Link
                            aria-disabled={currentPage >= totalPages}
                            className={`rounded-lg border px-3 py-2 ${currentPage >= totalPages ? "pointer-events-none text-gray-400" : "text-blue-700 hover:bg-blue-50"}`}
                            href={pageHref(Math.min(totalPages, currentPage + 1))}
                        >Next</Link>
                    </div>
                </nav>
            )}
        </div>
    )
}

export default SalesReturnTable

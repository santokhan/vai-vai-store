'use server';

import { getBrand } from "@/actions/brand";
import { getModel } from "@/actions/model";
import { getType } from "@/actions/product-type";
import SalesEntryForm from "@/components/form/sales/sales-entry";
import CustomerProvider from "@/context/customer-context";
import SalesRowProvider from "@/context/sales-context";
import SellerProvider from "@/context/seller-context";

type SalesEntryPageProps = {
    searchParams?: {
        imei?: string | string[];
    };
};

export default async function SalesEntryPage({ searchParams }: SalesEntryPageProps) {
    const productType = await getType();
    const brand = await getBrand();
    const model = await getModel();
    const imei = Array.isArray(searchParams?.imei) ? searchParams.imei[0] : searchParams?.imei;

    if (!productType || !brand || !model) {
        return null;
    }

    return (
        <SalesRowProvider>
            <CustomerProvider>
                <SellerProvider>
                    <SalesEntryForm productType={productType} brand={brand} model={model} initialImei={imei} />
                </SellerProvider>
            </CustomerProvider>
        </SalesRowProvider>
    )
}

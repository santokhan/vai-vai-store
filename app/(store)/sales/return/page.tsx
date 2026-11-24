import SalesReturn from "@/block/sales/return/Form";
import SalesReturnTable from "@/block/sales/return/Table";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { page?: string | string[]; search?: string | string[] } }) {
    const pageValue = Array.isArray(searchParams.page) ? searchParams.page[0] : searchParams.page;
    const searchValue = Array.isArray(searchParams.search) ? searchParams.search[0] : searchParams.search;
    const page = Number(pageValue) || 1;

    return (
        <>
            <SalesReturn />
            <SalesReturnTable page={page} search={searchValue ?? ""} />
        </>
    )
}

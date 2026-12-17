import { loadDevelopmentFundAction } from "@/actions/school/development-fund";
import { SchoolDevelopmentFundPage } from "@/components/school/SchoolDevelopmentFundPage";

export const metadata = { title: "Development Fund" };
export const dynamic = "force-dynamic";

export default async function SchoolDevelopmentFundRoute() {
  const initial = await loadDevelopmentFundAction();
  return <SchoolDevelopmentFundPage initial={initial} />;
}

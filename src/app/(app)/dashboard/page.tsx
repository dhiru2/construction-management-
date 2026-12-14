import { EmptyState } from "@/components/app/empty-state";
import { homeSections, type HomeSection } from "@/lib/home-rules";
import { requireUser } from "@/lib/session";
import {
  SimpleAccountsHome,
  SimpleAdminHome,
  SimpleLogisticsHome,
  SimpleRetailerHome,
  SimpleSalesHome,
} from "./simple-home-sections";

export default async function DashboardPage() {
  const { user } = await requireUser();
  const sections = homeSections(user.role);

  if (sections.length === 0) return <EmptyState title="Nothing here yet" />;

  const renderSection = (s: HomeSection) => {
    switch (s) {
      case "admin":
        return <SimpleAdminHome />;
      case "sales":
        return <SimpleSalesHome userId={user.id} />;
      case "accounts":
        return <SimpleAccountsHome />;
      case "logistics":
        return <SimpleLogisticsHome />;
      case "retailer":
        return <SimpleRetailerHome userId={user.id} />;
      case "cash":
        return null;
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {sections.map((s) => (
        <div key={s}>{renderSection(s)}</div>
      ))}
    </div>
  );
}

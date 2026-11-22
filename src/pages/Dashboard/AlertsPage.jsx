import { useOutletContext } from "react-router-dom";

import AlertsView from "./components/AlertsView";

export default function AlertsPage() {
  const { things, loading, error } = useOutletContext();
  return <AlertsView things={things} loading={loading} error={error} />;
}

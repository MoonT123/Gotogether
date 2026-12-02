import { useEffect, useState } from "react";
import { getApiHealth } from "../services/api";

export default function ApiStatusPage() {
  const [status, setStatus] = useState("Checking...");
  useEffect(() => { getApiHealth().then(data => setStatus(data.message)).catch(() => setStatus("API is not reachable")); }, []);
  return <main className="status-page"><h1>GoTogether API</h1><p>{status}</p><a href="/">Back to website</a></main>;
}
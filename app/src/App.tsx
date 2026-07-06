import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ProposalList } from "./components/ProposalList";
import { ProposalDetail } from "./components/ProposalDetail";
import { NewProposal } from "./components/NewProposal";

function ProposalRoute() {
  const { id } = useParams();
  return id ? <ProposalDetail id={id} /> : <Navigate to="/" replace />;
}

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<ProposalList />} />
        <Route path="/new" element={<NewProposal />} />
        <Route path="/proposal/:id" element={<ProposalRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default App;

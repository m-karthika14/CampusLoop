import { ServiceStatus } from '../components/ServiceStatus.jsx';

export function LandingPage() {
  return (
    <>
      <h1 className="text-3xl font-bold text-forest">Share resources. Build community. Waste less.</h1>
      <p className="mt-4 text-lg">
        CampusLoop helps students lend and borrow calculators, books, cameras and more from each other.
      </p>
      <ServiceStatus />
    </>
  );
}

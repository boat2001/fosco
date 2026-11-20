export default function Ad_Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="ad-lean-footer" role="contentinfo">
      <span>Need help? Contact the admissions office.</span>
      <span>© {year} Colport Systems Ltd.</span>
    </footer>
  );
}

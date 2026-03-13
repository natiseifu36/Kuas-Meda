// frontend/src/components/ui/PageHeader.tsx
const PageHeader = ({ title, actions }: any) => {
  return (
    <div className="flex justify-between items-center mb-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <div>{actions}</div>
    </div>
  );
};

export default PageHeader;

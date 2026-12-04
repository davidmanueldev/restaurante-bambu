export default function SectionHeaders({subHeader, mainHeader}) {
  return (
    <div className="mb-8">
      {subHeader && (
        <p className="text-xs font-medium text-stone-500 mb-1">
          {subHeader}
        </p>
      )}
      <h2 className="text-stone-900 font-medium text-2xl md:text-3xl tracking-tight leading-tight">
        {mainHeader}
      </h2>
    </div>
  );
}

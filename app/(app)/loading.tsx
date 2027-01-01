export default function AppGroupLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="space-y-2">
        <div className="h-3.5 w-16 rounded-full bg-surface-container" />
        <div className="h-7 w-44 rounded-[8px] bg-surface-container" />
      </div>
      <div className="h-40 rounded-[16px] bg-surface-container-low" />
      <div className="space-y-2.5">
        <div className="h-14 rounded-[12px] bg-surface-container-low" />
        <div className="h-14 rounded-[12px] bg-surface-container-low" />
        <div className="h-14 rounded-[12px] bg-surface-container-low" />
      </div>
    </div>
  );
}

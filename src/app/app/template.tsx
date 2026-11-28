export default function AppTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="animate-app-enter">{children}</div>;
}

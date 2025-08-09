export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="container mx-auto py-10 px-4">
      <div className="flex justify-center">
        <div className="w-full max-w-2xl">
          {children}
        </div>
      </div>
    </div>
  );
}

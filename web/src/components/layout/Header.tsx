interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 px-10 py-6 sticky top-0 z-10">
      <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
        {title}
      </h1>
    </header>
  );
}

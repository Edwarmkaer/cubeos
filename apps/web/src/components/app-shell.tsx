/** Marco de las vistas de la estación: mismos márgenes que la cabecera y espacio libre abajo para la cápsula. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-6 pt-6 pb-20 md:px-10 md:pt-10 md:pb-24 lg:px-14 lg:pt-14">
      {children}
    </main>
  );
}

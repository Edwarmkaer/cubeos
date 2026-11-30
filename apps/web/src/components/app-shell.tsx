/** Marco de las vistas de la estación: espacio libre abajo para la cápsula. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex h-[calc(100dvh-4rem)] min-h-0 min-w-0 shrink-0 flex-col overflow-hidden px-3 pb-20 md:px-6 md:pb-24 lg:px-10">
      {children}
    </main>
  );
}

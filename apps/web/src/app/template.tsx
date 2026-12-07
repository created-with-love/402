/** М'яка поява кожної сторінки; template, на відміну від layout, монтується наново. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}

export function start({ output, read, finish }) {
  const welcome =
    "~\n~   VIM · portfolio edition\n~\n~   Getting in was the easy part.\n~   Try :q, :q! or :wq to escape.\n~\n";
  output.textContent = welcome;
  read((value) => {
    if ([":q", ":q!", ":wq"].includes(value.trim())) finish();
    else output.textContent = welcome + "E45: Read-only. Escape works too.";
  });
}

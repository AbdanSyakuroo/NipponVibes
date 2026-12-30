/** Angka yang bergulir per digit saat nilainya berubah. */
export function Roll({ value, className = "" }: { value: string; className?: string }) {
  const chars = [...value];
  return (
    <span className={`whitespace-nowrap tabular-nums ${className}`}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="select-none">
        {chars.map((char, i) =>
          /\d/.test(char) ? (
            // Kunci dihitung dari kanan supaya satuan tetap satuan saat jumlah digit bertambah.
            <span key={chars.length - i} className="roll">
              <span style={{ transform: `translateY(-${Number(char) * 10}%)` }}>
                {Array.from({ length: 10 }, (_, d) => <span key={d}>{d}</span>)}
              </span>
            </span>
          ) : (
            <span key={`x${chars.length - i}`}>{char}</span>
          ),
        )}
      </span>
    </span>
  );
}

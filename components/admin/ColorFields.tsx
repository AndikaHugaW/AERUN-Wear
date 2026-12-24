import { COLOR_CHOICES, getColorStyle } from "@/lib/store/colors";
import { inputClass } from "./fields";

export type ColorRow = { key: string; name: string };

function Swatch({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      style={{ background: getColorStyle(name).background }}
      className="block w-10 h-10 flex-shrink-0 border border-neutral-300 rounded-lg"
    />
  );
}

/** Pilihan warna produk. Mengganti nama di sini berlaku untuk semua ukuran warna itu. */
export default function ColorFields({
  colors,
  onRename,
  onAdd,
  onRemove,
}: {
  colors: ColorRow[];
  onRename: (key: string, name: string) => void;
  onAdd: () => void;
  onRemove: (key: string) => void;
}) {
  return (
    <fieldset className="border-t border-gray-200 pt-6">
      <legend className="sr-only">Colors</legend>
      <p className="text-sm font-normal text-gray-900 mb-1">Colors *</p>
      <p className="text-xs text-gray-600 mb-4">
        A change here applies to every size of that color. For two colors, separate the names with a slash, such as
        Black/White. A new color gets the same sizes with 0 stock.
      </p>
      <div className="space-y-4">
        {colors.map((color, i) => (
          <div key={color.key}>
            <div className="flex items-center gap-3">
              <Swatch name={color.name} />
              <input
                aria-label={`Name of color ${i + 1}`}
                required
                maxLength={40}
                value={color.name}
                onChange={(e) => onRename(color.key, e.target.value)}
                className={inputClass}
                placeholder="Choose below or type a name"
              />
              <button
                type="button"
                onClick={() => onRemove(color.key)}
                disabled={colors.length === 1}
                aria-label={`Remove color ${color.name || i + 1} and its variants`}
                className="px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Remove
              </button>
            </div>
            {color.name.trim() && !getColorStyle(color.name).known && (
              <p className="mt-1 text-xs text-gray-600">
                This name is not in the palette, so its button in the store is white.
              </p>
            )}
            <details className="mt-2">
              <summary className="w-fit cursor-pointer text-sm text-gray-900 underline">Choose from palette</summary>
              <div className="mt-3 flex flex-wrap gap-2">
                {COLOR_CHOICES.map((choice) => {
                  const selected = choice.toLowerCase() === color.name.trim().toLowerCase();
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => onRename(color.key, choice)}
                      aria-pressed={selected}
                      style={{ background: getColorStyle(choice).background, color: getColorStyle(choice).color }}
                      className={`px-3 py-2 text-xs border border-neutral-300 rounded-lg hover:border-ink transition-colors ${
                        selected ? "ring-2 ring-black ring-offset-2" : ""
                      }`}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            </details>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="mt-4 px-4 py-2 border border-gray-300 text-gray-900 rounded-lg hover:bg-gray-50 transition-colors font-normal"
      >
        + Add Color
      </button>
    </fieldset>
  );
}

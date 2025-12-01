import { MoreVertical } from "lucide-react";

export function DropdownMenu({
  cardId,
  activeDropdown,
  onDropdownClick,
  options,
}) {
  return (
    <div className="relative">
      <button
        onClick={(e) => onDropdownClick(cardId, e)}
        className="p-1 hover:bg-gray-100 rounded"
        aria-label="More options"
      >
        <MoreVertical className="w-4 h-4 text-slate-400" />
      </button>

      {activeDropdown === cardId && (
        <div className="absolute right-0 top-8 z-50 bg-white rounded-lg shadow-lg border border-gray-200 py-1 min-w-[160px]">
          {options.map((option, index) => (
            <button
              key={index}
              onClick={() => {
                option.action();
                onDropdownClick(null);
              }}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-gray-100"
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

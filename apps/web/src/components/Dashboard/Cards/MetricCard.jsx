import { AlertTriangle, AlertCircle, CheckCircle } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

export function MetricCard({
  cardId,
  title,
  value,
  subtitle,
  icon,
  iconColor,
  status = "normal",
  activeDropdown,
  onDropdownClick,
  dropdownOptions,
}) {
  const getStatusColor = () => {
    switch (status) {
      case "warning":
        return "border-amber-400 bg-amber-50";
      case "critical":
        return "border-red-400 bg-red-50";
      default:
        return "border-transparent bg-white";
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case "critical":
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return <CheckCircle className="w-4 h-4 text-green-500" />;
    }
  };

  return (
    <article
      className={`rounded-[12px] md:rounded-[14px] p-6 shadow-sm border ${getStatusColor()} space-y-4`}
    >
      <div className="flex justify-between items-start">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide">
          {title}
        </h3>
        <div className="flex space-x-2">
          {getStatusIcon()}
          <DropdownMenu
            cardId={cardId}
            activeDropdown={activeDropdown}
            onDropdownClick={onDropdownClick}
            options={dropdownOptions}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <p className="text-2xl font-semibold text-slate-700">{value}</p>
          <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
        </div>
        <div className={`p-3 rounded-full ${iconColor} text-white`}>{icon}</div>
      </div>
    </article>
  );
}

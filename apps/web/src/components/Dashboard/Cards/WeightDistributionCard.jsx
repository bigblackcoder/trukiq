import { DropdownMenu } from "./DropdownMenu";

export function WeightDistributionCard({
  telemetryData,
  activeDropdown,
  onDropdownClick,
}) {
  // Calculate estimated weight distribution
  const steerWeight = 12000;
  const driveWeight = Math.round(telemetryData.total_weight * 0.35);
  const trailerWeight = Math.round(telemetryData.total_weight * 0.55);

  const axles = [
    { name: "Steer", weight: steerWeight, limit: 12000, color: "bg-blue-500" },
    { name: "Drive", weight: driveWeight, limit: 34000, color: "bg-green-500" },
    {
      name: "Trailer",
      weight: trailerWeight,
      limit: 34000,
      color: "bg-purple-500",
    },
  ];

  return (
    <article className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide">
          Weight Distribution
        </h3>
        <DropdownMenu
          cardId="weight-distribution"
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
          options={[
            {
              label: "Weight Calculator",
              action: () => console.log("Weight calculator"),
            },
            {
              label: "Load History",
              action: () => console.log("Load history"),
            },
            {
              label: "DOT Compliance",
              action: () => console.log("DOT compliance"),
            },
          ]}
        />
      </div>

      <div className="space-y-4">
        {axles.map((axle, index) => {
          const percentage = (axle.weight / axle.limit) * 100;
          const isOverweight = percentage > 100;

          return (
            <div key={index}>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-medium text-slate-700">
                  {axle.name} Axle
                </span>
                <span
                  className={`${isOverweight ? "text-red-600" : "text-slate-600"}`}
                >
                  {axle.weight.toLocaleString()} / {axle.limit.toLocaleString()}{" "}
                  lbs
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    isOverweight ? "bg-red-500" : axle.color
                  }`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

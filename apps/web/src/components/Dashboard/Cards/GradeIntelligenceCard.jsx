import { Zap } from "lucide-react";
import { DropdownMenu } from "./DropdownMenu";

export function GradeIntelligenceCard({
  gradeData,
  activeDropdown,
  onDropdownClick,
}) {
  const upcomingGrades = gradeData.upcoming_grades.slice(0, 6);

  return (
    <article className="bg-white rounded-[12px] md:rounded-[14px] p-6 shadow-sm border border-transparent">
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xs font-medium text-slate-500 uppercase tracking-wide flex items-center">
          <Zap className="w-3 h-3 mr-1" />
          Grade Intelligence
        </h3>
        <DropdownMenu
          cardId="grade-intelligence"
          activeDropdown={activeDropdown}
          onDropdownClick={onDropdownClick}
          options={[
            {
              label: "Full Route Profile",
              action: () => console.log("Route profile"),
            },
            {
              label: "Export Grade Data",
              action: () => console.log("Export grades"),
            },
            {
              label: "Set Grade Alerts",
              action: () => console.log("Grade alerts"),
            },
          ]}
        />
      </div>

      <div className="space-y-3">
        <div className="text-xs text-slate-600 mb-2">Next 3 miles:</div>
        {upcomingGrades.map((segment, index) => {
          const isSignificant = Math.abs(segment.grade_percentage) >= 3;
          const gradeType =
            segment.grade_percentage > 0
              ? "climb"
              : segment.grade_percentage < 0
                ? "descent"
                : "level";

          return (
            <div key={index} className="flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-500">
                  {segment.mile.toFixed(1)} mi
                </span>
                {isSignificant && (
                  <span
                    className={`text-xs px-1 rounded ${
                      gradeType === "climb"
                        ? "bg-orange-100 text-orange-700"
                        : gradeType === "descent"
                          ? "bg-red-100 text-red-700"
                          : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {gradeType === "climb"
                      ? "climb"
                      : gradeType === "descent"
                        ? "descent"
                        : "level"}
                  </span>
                )}
              </div>
              <span
                className={`text-sm font-medium ${
                  isSignificant
                    ? gradeType === "descent"
                      ? "text-red-600"
                      : "text-orange-600"
                    : "text-slate-700"
                }`}
              >
                {segment.grade_percentage > 0 ? "+" : ""}
                {segment.grade_percentage}%
              </span>
            </div>
          );
        })}
      </div>
    </article>
  );
}

import { useState, useEffect } from "react";

export function useDropdown() {
  const [activeDropdown, setActiveDropdown] = useState(null);

  const handleDropdownClick = (cardId, event) => {
    event.stopPropagation();
    setActiveDropdown(activeDropdown === cardId ? null : cardId);
  };

  useEffect(() => {
    const handleClickOutside = () => setActiveDropdown(null);
    if (activeDropdown) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [activeDropdown]);

  return { activeDropdown, handleDropdownClick };
}

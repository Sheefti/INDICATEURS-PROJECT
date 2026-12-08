import React from "react";
import "../public/css/Toolbox.css";

export default function ToolboxPopup({ children, open, onClose }) {
  if (!open) return null;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="toolbox-modal" onClick={(e) => e.stopPropagation()}>
        <div className="panelHeader">
          <h2>Toolbox · Calcul de projection</h2>
          <button className="closeBtn" onClick={onClose}> ✕ </button>
        </div>
        <div className="toolbox-content"> {children} </div>
      </div>
    </div>
  );
}
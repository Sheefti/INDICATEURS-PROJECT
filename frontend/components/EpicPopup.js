"use client";

import { useState, useRef, startTransition } from "react";
import _ from 'lodash';
import "../public/css/ConfigPopup.css";

export default function EpicPopup(epic) {
  const [open, setOpen] = useState(false);
  const modalRef = useRef(null);
  const togglePopup = () => { setOpen(!open); };
  const closePopup = () => setOpen(false);
  const handleClickOutside = (e) => {
    if (modalRef.current && !modalRef.current.contains(e.target)) {
      closePopup();
    }
  };

  return (
    <>
      <div className="config-icon" onClick={togglePopup}>⚙️</div>
      {open && (
        <div className="overlay" onClick={handleClickOutside}>
          <div className="modal large" ref={modalRef}>
            <button className="close-btn" onClick={closePopup}> ✕ </button>
            <h2> {epic.name} </h2>
            <div className="container"></div>
          </div>
        </div>
      )}
    </>
  );
}
"use client";

import { ArrowDownUp, Keyboard, MousePointer2, Radio } from "lucide-react";
import { useState } from "react";

const demoActions = [
  { label: "Click", icon: MousePointer2, result: "Apply selected", activity: "Click mirrored to both followers." },
  { label: "Type", icon: Keyboard, result: "Weekly report", activity: "Typing mirrored to both followers." },
  { label: "Scroll", icon: ArrowDownUp, result: "Scrolled to details", activity: "Scrolling mirrored to both followers." },
] as const;

const profiles = ["Leader", "Follower 01", "Follower 02"];

export function ProductPreview() {
  const [action, setAction] = useState<(typeof demoActions)[number]>(demoActions[0]);

  return (
    <section className="landing-preview" id="preview" aria-labelledby="mirror-preview-title" tabIndex={-1}>
      <header className="landing-preview-bar">
        <h2 id="mirror-preview-title">Interactive preview</h2>
        <span><Radio size={15} aria-hidden="true" /> Mirroring</span>
      </header>
      <div className="landing-preview-body">
        {profiles.map((profile, index) => (
          <div className={index === 0 ? "landing-profile landing-leader" : "landing-profile"} key={profile}>
            <div className="landing-window-bar"><span className="landing-window-dots" aria-hidden="true" /><strong>{profile}</strong></div>
            <div className="landing-window-content" aria-hidden="true">
              <span className="landing-window-line" /><span className="landing-window-line short" />
              <span className="landing-window-result"><action.icon size={14} /> {action.result}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="landing-preview-controls" aria-label="Mirror a demo action" role="group">
        {demoActions.map((option) => (
          <button key={option.label} type="button" aria-pressed={action === option} onClick={() => setAction(option)}><option.icon size={16} aria-hidden="true" /> {option.label}</button>
        ))}
      </div>
      <p className="landing-preview-caption" role="status">{action.activity}</p>
    </section>
  );
}

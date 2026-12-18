import Image from 'next/image';
import { Check } from 'lucide-react';
import { yearLabel } from '@/lib/recruitment/options';

export type PassMember = { name: string; year: string; roll: string };

type Props = {
  title: string;
  teamName: string;
  /** The problem statement's title. */
  problemTitle: string;
  members: PassMember[];
  finale: string | null;
  registered?: boolean;
  /** One person on their own: a solo pass, with no lead marked. */
  solo?: boolean;
};

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0).toUpperCase()).join('') || '?';
}

/**
 * The team's (or solo entrant's) pass, filled in live as the form is typed, and stamped once the
 * team is registered. Decoration that mirrors the form; the form holds the data.
 */
export function TeamPass({ title, teamName, problemTitle, members, finale, registered, solo = members.length === 1 }: Props) {
  return (
    <figure className="hk-pass" data-registered={registered || undefined} aria-label={solo ? 'Your pass, filled in from the form' : 'Your team pass, filled in from the form'}>
      <span className="hk-pass-slot" aria-hidden="true" />
      <div className="hk-pass-head">
        <span className="hk-pass-brand">
          <Image className="hk-pass-compass" src="/assets/compass.svg" width={30} height={30} alt="" />
          <span>{title}</span>
        </span>
        <span className="hk-pass-kind">{solo ? 'Solo pass' : 'Team pass'}</span>
      </div>
      <div className="hk-pass-body">
        <p className="hk-pass-label">{solo ? 'Entry' : 'Team'}</p>
        <p className="hk-pass-team" data-empty={!teamName || undefined}>{teamName || (solo ? 'Your entry name' : 'Your team name')}</p>
        <p className="hk-pass-label hk-pass-label-gap">Problem</p>
        <p className="hk-pass-problem" data-empty={!problemTitle || undefined}>{problemTitle || 'Your problem statement title'}</p>
        <ul className="hk-pass-members">
          {members.map((member, index) => (
            <li key={index} data-empty={!member.name || undefined}>
              <span className="hk-pass-avatar" aria-hidden="true">{member.name ? initials(member.name) : index + 1}</span>
              <span className="hk-pass-person">
                <b>{member.name || (solo ? 'Your name' : index === 0 ? 'Team leader' : `Member ${index + 1}`)}</b>
                <small>{[member.year && yearLabel(member.year), member.roll.toUpperCase()].filter(Boolean).join(' · ') || 'Year · roll number'}</small>
              </span>
              {index === 0 && !solo && <span className="hk-pass-lead">Lead</span>}
            </li>
          ))}
        </ul>
      </div>
      <div className="hk-pass-foot">
        <span>{finale ? `Finale ${finale}` : 'Finale in January'}</span>
        <span>On campus</span>
      </div>
      {registered && <span className="hk-pass-stamp"><Check size={16} strokeWidth={2.4} aria-hidden="true" />Registered</span>}
    </figure>
  );
}

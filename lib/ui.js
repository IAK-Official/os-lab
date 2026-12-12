/* Class strings shared by more than one component. Tailwind's answer to
   repetition is a component, and these are the bits that sit *inside*
   several components rather than being components themselves. */

export const card =
  'bg-[var(--surface-1)] border border-[var(--line)] rounded-[14px] shadow-[var(--shadow)] overflow-hidden';

export const cardHeader =
  'flex items-center gap-2.5 px-[13px] py-[9px] border-b border-[var(--line)] ' +
  'font-mono text-[10px] tracking-[0.1em] uppercase text-[var(--text-faint)]';

export const controlLabel =
  'font-mono text-[9.5px] tracking-[0.08em] uppercase text-[var(--text-faint)]';

/* The sandbox controls are plain <label>/<select>/<input> elements, so the
   group styles its own children rather than tagging each one. */
export const controlGroup =
  'flex flex-col gap-[3px] ' +
  '[&_label]:font-mono [&_label]:text-[9.5px] [&_label]:tracking-[0.08em] ' +
  '[&_label]:uppercase [&_label]:text-[var(--text-faint)] ' +
  '[&_select]:h-7 [&_select]:rounded-[7px] [&_select]:border [&_select]:border-[var(--line)] ' +
  '[&_select]:bg-[var(--surface-1)] [&_select]:text-[var(--text-primary)] ' +
  '[&_select]:font-mono [&_select]:text-xs [&_select]:px-[7px] ' +
  '[&_input]:w-[116px] [&_input]:accent-[var(--accent)] ' +
  '[&_:disabled]:opacity-45';

export const sidebarHeading =
  'font-mono text-[10px] tracking-[0.11em] uppercase text-[var(--text-faint)] px-2';

export const swatch = 'w-[9px] h-[9px] rounded-[3px] shrink-0';

export const legendRow =
  'inline-flex items-center gap-1.5 font-mono text-[10.5px] text-[var(--text-secondary)]';

/** Joins class names, skipping anything falsy. */
export const cx = (...parts) => parts.filter(Boolean).join(' ');

export const dataTable =
  'w-full border-collapse font-mono text-xs ' +
  '[&_th]:px-[13px] [&_th]:py-1.5 [&_th]:text-right [&_th]:border-b [&_th]:border-[var(--line)] ' +
  '[&_th]:text-[9.5px] [&_th]:tracking-[0.08em] [&_th]:uppercase [&_th]:text-[var(--text-faint)] [&_th]:font-medium ' +
  '[&_td]:px-[13px] [&_td]:py-1.5 [&_td]:text-right [&_td]:border-b [&_td]:border-[var(--line)] ' +
  '[&_td]:[font-variant-numeric:tabular-nums] ' +
  '[&_th:first-child]:text-left [&_td:first-child]:text-left ' +
  '[&_tbody_tr:last-child_td]:border-b-0';

/** A card that follows another card in the same column. */
export const cardStacked = card + ' mt-[14px]';

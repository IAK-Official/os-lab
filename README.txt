===============================================================================
  OS LAB — INTERACTIVE OPERATING SYSTEMS SIMULATIONS
===============================================================================

  Live app :  https://os-lab-inky.vercel.app/
  Source   :  https://github.com/IAK-Official/os-lab
  GitHub   :  IAK-Official

  Nothing needs to be installed to use it. Open the live link in any modern
  browser, on desktop or phone, and it works.


-------------------------------------------------------------------------------
  WHAT IT IS
-------------------------------------------------------------------------------

A web application that teaches operating systems by running them.

Fourteen lessons across 105 steps cover CPU scheduling, page replacement,
concurrency and deadlock, address translation, disk scheduling, inodes and
RAID.

The important part: every visualisation is driven by a real simulation of the
algorithm. Nothing is a pre-recorded animation or a hand-drawn diagram. The
shapes moving on screen are computed by the same code that produces the
numbers in the metric tiles, so the two can never disagree.


-------------------------------------------------------------------------------
  WHAT IT COVERS
-------------------------------------------------------------------------------

  01 SCHEDULING
     1. First Come, First Served ...... FIFO, convoy effect, Gantt charts
     2. Priority & Aging .............. starvation and how aging fixes it
     3. Multilevel Feedback ........... MLFQ, queue demotion, priority boost
     4. Real-Time Deadlines ........... EDF vs RMS, deadline misses

  02 CONCURRENCY
     1. The Race Condition ............ counter++ as three instructions
     2. Locks & Semaphores ............ counting semaphores, permit counts
     3. Deadlock ...................... lock ordering, cycle detection

  03 MEMORY
     1. Address Translation ........... virtual to physical, page tables, TLB
     2. Page Replacement .............. FIFO, LRU, Optimal, Clock
     3. Belady's Anomaly .............. more frames, more faults
     4. Thrashing ..................... the cliff, not the slope

  04 STORAGE
     1. Disk Scheduling ............... FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK
     2. inodes & Indirect Blocks ...... direct/indirect pointers, max file size
     3. RAID .......................... levels 0, 1, 5, 6


-------------------------------------------------------------------------------
  HOW TO USE IT
-------------------------------------------------------------------------------

  Pick a lesson from the sidebar on the left.

  Each step gives a short explanation plus a plain-language analogy, then the
  simulation itself.

  TRANSPORT BAR (under the simulation)
      Play / Pause ....... start and stop the run
      Slider ............. jump to any moment, forwards or backwards
      1x ................. change playback speed
      Restart arrow ...... back to the beginning

  METRIC TILES (above the simulation)
      Update live as the simulation runs. The tile with the blue edge is the
      one that step is actually about. "ends at" shows where the number will
      finish, so a value still moving can be read against its destination.

  SANDBOX (below the simulation, on later steps)
      Change the algorithm, the time quantum, the number of frames, and watch
      the result change immediately. This is where most of the learning is.

  HEADER BUTTONS (top right)
      Table icon ......... shows the whole simulation as numbers in a table,
                           useful for exam preparation and for checking work
      Sun icon ........... light / dark theme

  KEYBOARD
      Left and right arrow keys move between steps.

  Every step has its own address of the form /lesson/step — for example
  https://os-lab-inky.vercel.app/raid/2/ — so any step can be bookmarked,
  linked, or sent to someone else directly.


-------------------------------------------------------------------------------
  TECHNOLOGY
-------------------------------------------------------------------------------

  Next.js 16 (App Router)       React 19
  JavaScript (no TypeScript)    Tailwind CSS v4
  HTML5 Canvas for rendering    Static export — no server at runtime
  Deployed on Vercel            Requires Node.js 20.9+ to build


-------------------------------------------------------------------------------
  HOW IT IS BUILT
-------------------------------------------------------------------------------

The design rule behind the whole project:

      NOTHING THAT COMPUTES A SIMULATION KNOWS THAT A BROWSER EXISTS.

The code is three layers that only ever depend downward:

      lib/engines/    pure functions:  simulate(config) -> {frames, summary}
      lib/render/     pure drawing:    draw(context, frameA, frameB, t)
      components/     React, at the edges only

ENGINES
  Each engine is one pure function. Given a configuration it runs the
  algorithm to completion and returns an array of FRAMES — one snapshot of
  the whole machine per tick — plus the final metrics. No DOM, no timers, no
  randomness: the same input always gives exactly the same output.

  Seven engines: scheduling, paging, threads, translation, disk, inode, raid.

WHY FRAMES MATTER
  Because the engine runs to completion up front, the timeline is just an
  array index. Play, pause, step backwards, scrubbing and speed control all
  fall out of that for free — there is no separate "rewind" code anywhere in
  the project.

RENDERERS
  Fourteen renderers paint one frame onto a 2D canvas, interpolating toward
  the next frame so motion stays smooth at any speed. They read their colours
  from CSS custom properties at draw time, which is why light and dark mode
  are a single attribute flip and the simulations repaint automatically.

CONTENT
  The lessons are data, not code — one file per lesson. Editing a lesson's
  wording touches no other file.


-------------------------------------------------------------------------------
  CORRECTNESS
-------------------------------------------------------------------------------

Because the engines are pure functions, they can be tested without a browser.

      npm run check

runs 118 assertions against hand-computed, textbook-correct answers: Gantt
charts, page-fault counts, Belady's anomaly, deadlock cycles, disk head
movement totals, RAID capacities and more. It ends with "All engine checks
passed."

Two real content bugs this suite caught during development, both now fixed
and guarded by assertions:

  1. The priority-aging lesson used a priority gap that aging could never
     close, so the demonstration did not actually demonstrate anything.

  2. The thrashing lesson claimed no policy could help. Optimal in fact
     halves the faults. It now says, correctly, that no IMPLEMENTABLE policy
     helps — which is the real lesson.


-------------------------------------------------------------------------------
  RUNNING IT LOCALLY
-------------------------------------------------------------------------------

Requires Node.js 20.9 or newer (check with: node -v)

      git clone https://github.com/IAK-Official/os-lab.git
      cd os-lab
      npm install
      npm run dev

Then open http://localhost:3000

  COMMANDS
      npm run dev ............ development server with hot reload
      npm run build .......... pre-renders every step into a static site
                               in out/ — that folder is the whole
                               application and needs no server
      npm run serve:static ... serves the out/ folder locally
      npm run check .......... the 118 engine assertions (needs no
                               dependencies at all — plain Node)
      npm run lint ........... ESLint

  NOTE: if you change next.config.mjs or a route setting, stop the dev
  server (Ctrl+C) and start it again. Hot reload does not pick those up.


-------------------------------------------------------------------------------
  PROJECT LAYOUT
-------------------------------------------------------------------------------

      app/                pages and routing (App Router)
        layout.js           HTML shell; applies the saved theme before paint
        globals.css         the only stylesheet; design tokens live here
        page.js             home page
        not-found.js        styled 404
        [lesson]/[step]/    generates all 105 step pages at build time

      components/         the React interface
        LessonShell.jsx     page frame, header, theme, keyboard navigation
        Sidebar.jsx         lesson list
        Narration.jsx       step text, step chips, glossary
        Pager.jsx           Back / Next
        MetricTiles.jsx     the live numbers
        Transport.jsx       play / pause / scrub / speed
        SimCanvas.jsx       the single bridge between React and <canvas>
        *View.jsx           wires each lesson family to its engine

      lib/
        engines/            the simulations (pure, no browser)
        render/             the drawing code (pure)
        content/            the lessons, as data
        hooks/              animation loop and simulation clock
        ui.js               shared Tailwind class strings

      scripts/
        check-engines.mjs   the 118 assertions

  Generated, not committed: node_modules/ .next/ out/


-------------------------------------------------------------------------------
  ACCESSIBILITY
-------------------------------------------------------------------------------

  - The table view exposes every simulation as plain numbers, so nothing is
    conveyed by colour or animation alone.
  - Arrow keys move between steps, except while a control has focus.
  - The system "reduce motion" setting disables transitions.
  - Every step is a real URL, so steps can be linked and bookmarked.
  - Light and dark themes, with the choice remembered between visits.


===============================================================================
  Live app : https://os-lab-inky.vercel.app/
  Source   : https://github.com/IAK-Official/os-lab
===============================================================================

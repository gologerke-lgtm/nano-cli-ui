# nano-cli-ui

Zero-dependency ANSI terminal tables, progress bars, spinners, and status badges for Node.js command-line applications.

## Features
- ANSI-Aware Box Tables: Calculates visible character widths after stripping escape sequences so colored badges never misalign columns.
- Progress Bars & Spinners: Includes deterministic ProgressBar renderers and TTY-safe Spinner animations with succeed/fail states.
- Zero Dependencies: Pure Node.js with automatic plain-text fallback when --no-color is passed.

## Usage
Preview the terminal components with node bin/cli.js and run tests with npm test.

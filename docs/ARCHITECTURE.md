# Code modularisation: rules and design principles

Applies to ARCH-0001. These rules govern how the code is organised and changed. Business rules are deliberately left out.

## 1. Principles

1. **Organise by business module.** Each screen has one folder that holds everything specific to it.
2. **One responsibility per file.** A file draws, or handles actions, or calculates, or stores.
3. **One home for each thing.** A calculation, a format or a stored value is defined once and reused.
4. **Dependencies point one way.** Screens use the shared layers. Shared layers never use screens.
5. **Change structure and behaviour separately.** A change that moves code does not change what it does.
6. **Keep it small.** No build step and no third-party library without a stated need.

## 2. Layout

```
index.html           header, navigation bar, pop-up message
src/
  main.js            start-up only: load, mount the screens, connect them
  app/               moving between screens
  features/<name>/   one folder per screen
  domain/            calculations
  data/              stored records
  shared/            common screen parts and common styles
```

## 3. Who may use whom

| Folder | May import from | Must not |
| --- | --- | --- |
| `main.js` | anything | hold screen logic or calculations |
| `app/` | nothing | import a screen. `main.js` tells it which screens exist |
| `features/<name>/` | its own folder, `app/`, `domain/`, `data/`, `shared/` | import another screen's folder |
| `domain/` | `domain/` | touch the page, storage or stored state |
| `data/` | `data/`, `shared/format.js` | touch the page |
| `shared/` | `shared/` | read or write records |

If two screens need the same thing, move it down to `domain/`, `data/` or `shared/`. Do not import across screens.

## 4. Inside a screen folder

| File | Holds |
| --- | --- |
| `view.js` | The screen's layout and the code that fills it |
| `actions.js` | What happens on a click or typed entry: check, save through `data/`, redraw |
| `<name>.css` | Styles only this screen uses |

A screen that only displays has no `actions.js`. A large action that writes several records may have its own file.

Each `view.js` exports `markup`. A screen with something to refresh on opening exports a draw function. A screen with buttons exports `init(root)` from `actions.js`, or from `view.js` if it only switches what is shown.

## 5. Screen events

- No `onclick` or other handler attributes in the layout.
- Mark an element with `data-action` (click), and attach one listener to the screen's root in `init`.
- Carry values such as a name in `data-*` attributes, never inside a string of code.
- Element ids are unique across the whole app.

## 6. Data and storage

- Only `data/store.js` reads or writes browser storage.
- Screens read and change records through functions in `data/`. They never edit stored objects themselves.
- A change function updates the records in memory. The action calls `persist()` once, after all its changes.
- Do not rename stored fields or the storage key without a migration for existing data.
- Entries typed but not yet saved live in `data/draft.js`.

## 7. Calculations

- Functions in `domain/` take values and return values. They have no side effects.
- A calculation used on screen or in a saved record is written there, not repeated in a screen.

## 8. Styles

- Used by one screen: that screen's CSS file.
- Used by two or more: `shared/components.css`.
- Colours, page layout and navigation: `shared/base.css`.
- A small-screen (`@media`) rule sits in the same file as the rule it adjusts.

## 9. Naming

- Folders and CSS files: lower case with hyphens, such as `cash-deposit`.
- Script files: `camelCase.js`.
- Functions: a verb first, such as `renderInventory` or `recordDeposit`.

## 10. Adding a new screen

1. Create `features/<name>/` with `view.js`, and `actions.js` if it has buttons.
2. Add records in `data/` and calculations in `domain/` as needed.
3. Register the screen in `main.js` and add its tab in `index.html`.
4. Link its CSS file in `index.html`.

## 11. Managing changes

- One pull request has one purpose: restructure, fix or feature.
- A restructure is checked by running the same full day before and after, and comparing every figure.
- A fix says what behaviour changes.
- Update this document in the same pull request that changes a rule.

## Running the app

The scripts are browser modules, so the app must be served by a web server. Opening `index.html` directly from a folder does not work. For a local check, run `python3 -m http.server` in the project folder.

# Test plan

The first automated test pass will cover pure simulation components as they are extracted from the WinForms host.

## Manual M1 validation (Windows required)

- [ ] Overlay appears on every connected display.
- [ ] Mouse clicks pass through to desktop applications.
- [ ] Overlay does not activate or steal keyboard focus.
- [ ] Different display resolutions and negative virtual-screen coordinates work.
- [ ] Mixed-DPI monitors align correctly.
- [ ] Animation remains stable after display topology changes.
- [ ] CPU/GPU usage is measured at 60 Hz and under battery saver.

The GitHub-connected environment cannot execute a Windows desktop GUI build; these checks must be run on Windows.

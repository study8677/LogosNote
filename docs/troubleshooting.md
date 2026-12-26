# Troubleshooting

This guide covers common problems when running LogosNote locally.

## The app does not start

1. Confirm that dependencies installed cleanly from the repository root.
2. Start the app with the command in the README and read the first error in the terminal.
3. Check that the port used by the dev server is free.
4. Hard refresh the browser tab after restarting.

## AI features do not reply

1. If you use Ollama, confirm that it is running and that the model named in your settings is installed.
2. If you use a cloud provider, check that the API key is set in the app settings and has not expired.
3. Test with one short note before trying clustering or question answering over many notes.
4. Check the browser console and server terminal at the time of the failure.

## Notes do not appear or search misses a note

Wait for indexing to finish after adding notes, then search for a distinctive word from the note. If you changed devices or browsers, confirm that you are looking at the same local data or synced account. Export a backup before clearing browser storage.

## Reporting a problem

Open an issue with your operating system, browser or desktop version, how you started the app, whether you used Ollama or a cloud provider, and the full error with API keys and note contents removed.

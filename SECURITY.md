# Security and trust

The maintained line is 0.1.x. Treat scenario modules as trusted source code. For shared data accept only replay JSON through load, never eval, imports or a pasted state object. The reader caps text at 32,768 UTF-16 code units and actions at the scenario length. A replay can be edited and is unsuitable for competitive scoring. The demo writes only its latest local replay and makes no analytics requests.

If you find a flaw, use the repository Security tab's private reporting option when available. Otherwise open a minimal issue requesting a private channel. Withhold exploit details, credentials, personal data and live saves until a private channel exists. Include the affected version and a sanitized reproduction.

# FinVoice

An offline-first financial assistant for small businesses and informal merchants.

## Features
- Natural language transaction entry.
- Automatic transaction parsing.
- Experimental local AI classification.
- Offline-first transaction management.
- IndexedDB local persistence.
- Voice input where supported.
- Progressive Web App (PWA).
- Financial dashboard.

## Technology

- Next.js
- React
- TypeScript
- Tailwind CSS
- IndexedDB
- Transformers.js
- Web Workers
- Serwist

## Installation

Requirements: Node.js and npm.

Clone the repository:

    git clone https://github.com/YOUR_USERNAME/FinVoice.git
    cd FinVoice
    npm install
    npm run dev

Open http://localhost:3000.

## Development checks

    npx tsc --noEmit
    npm run lint
    npm run build

## Privacy

Transactions are stored locally in IndexedDB. Local AI classification is experimental. Review the implementation before using sensitive financial data.

## Contributing

Contributions are welcome!

You can report bugs, improve the parser, enhance AI classification, add tests, improve the interface or documentation.

1. Fork the repository.
2. Create a branch.
3. Make your changes.
4. Test your changes.
5. Submit a Pull Request.

Never commit secrets, API keys, environment files or personal data.

## Project status

FinVoice is an experimental open-source project under active development.

## License

Licensed under the Apache License 2.0. See LICENSE.

// Аргументи командного рядка: адреса, порт і директорія для фото — усі обов'язкові
const path = require('path');
const { Command, InvalidArgumentError } = require('commander');

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('порт має бути цілим числом від 1 до 65535');
  }
  return port;
}

function parseArgs(argv = process.argv) {
  const program = new Command();
  program
    .name('inventory')
    .description('Сервіс інвентаризації')
    .requiredOption('-H, --host <host>', 'адреса, на якій слухає сервер, наприклад 0.0.0.0')
    .requiredOption('-p, --port <port>', 'порт сервера', parsePort)
    .requiredOption('-d, --photos-dir <dir>', 'директорія для файлів фото')
    .showHelpAfterError('(усі параметри: node src/server.js --help)')
    .parse(argv);

  const options = program.opts();
  return {
    host: options.host,
    port: options.port,
    photosDir: path.resolve(options.photosDir),
  };
}

module.exports = { parseArgs };

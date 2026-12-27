export function corsOptions(clientOrigin) {
  return {
    origin: [clientOrigin],
    credentials: true,
  };
}

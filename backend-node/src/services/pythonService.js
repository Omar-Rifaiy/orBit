const PYTHON_ENGINE_URL = process.env.PYTHON_ENGINE_URL;

if (!PYTHON_ENGINE_URL) {
  throw new Error("PYTHON_ENGINE_URL is not configured.");
}

export const callPythonEngine = async (endpoint, payload) => {
  const url = `${PYTHON_ENGINE_URL}${endpoint}`;

  let response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000),
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      const timeoutError = new Error("Python Engine request timed out.");
      timeoutError.statusCode = 504;
      throw timeoutError;
    }

    const connectionError = new Error("Could not connect to Python Engine.");

    connectionError.statusCode = 503;
    throw connectionError;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const pythonError = new Error(
      data?.detail || "Python Engine returned an error.",
    );

    pythonError.statusCode = response.status;
    pythonError.details = data;

    throw pythonError;
  }

  return data;
};

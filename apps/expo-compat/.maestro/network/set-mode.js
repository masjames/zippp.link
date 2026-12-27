const response = http.post("http://127.0.0.1:45318/__fixture/" + MODE, { body: "" });
if (response.status !== 204) throw new Error("Could not change the fixture API connection");

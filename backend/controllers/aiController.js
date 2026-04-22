exports.chatAI = (req, res) => {
  const { message } = req.body;

  let reply = "";

  if (message.toLowerCase().includes("risk")) {
    reply = "Based on current vitals, patient is at medium risk.";
  } else if (message.toLowerCase().includes("summary")) {
    reply = "Generating clinical summary for selected patient.";
  } else if (message.toLowerCase().includes("appointment")) {
    reply = "You have 4 appointments scheduled for today.";
  } else {
    reply = "I can help with patient insights, reports, and clinical decisions.";
  }

  res.json({ reply });
};
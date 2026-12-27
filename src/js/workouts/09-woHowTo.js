/* ---------- Instructions page: the Workouts part (b107, personal tracker only) ---------- */
function woHowTo() {
  return htmlEl(
    '<div class="panel howto"><h2><span class="hdrwrap"><span class="pill">Optional</span>Your workouts</span><button class="btn sm" data-go="workouts">Go to Workouts</button></h2><div class="pbody">' +
      "<p><b>Bring in your Hevy history</b></p><ol>" +
      "<li>In the Hevy app, export your workouts. You get a file named workout_data.csv.</li>" +
      "<li>Here, tap <b>Workouts</b>, scroll to the bottom and tap <b>Import from Hevy</b>. Pick the file. Importing the same file twice adds nothing twice.</li></ol>" +
      "<p><b>Do a workout</b></p><ol>" +
      "<li>Tap <b>Start workout</b> and pick a routine, or <b>Empty workout</b>. To build a routine, open the <b>Routines</b> tab and tap <b>New routine</b>.</li>" +
      "<li>The weight and reps start at what you did last time. Change them with minus and plus, or tap the number and type.</li>" +
      "<li>Tap <b>Finish set</b>. The rest timer starts and the next set comes up. Tap any set or exercise in the list to jump to it.</li>" +
      "<li><b>Plates</b> shows what to load on each side (barbell and machine exercises). <b>Rest</b> changes the timer. <b>Normal set</b> switches to warm-up, drop set or failure.</li>" +
      "<li>Tap <b>Finish</b> at the top when you are done. Only the sets you finished are saved.</li></ol>" +
      "<p><b>See it on your lock screen</b></p><ol>" +
      "<li>During a workout, scroll to the bottom, tap <b>Show on lock screen</b> and choose <b>Allow</b>. You do this once on each phone. If the button says <b>Turn on rest alert</b>, tap that.</li>" +
      "<li>Lock your phone. Your next set shows there; tap it to go back to the workout.</li>" +
      "<li>When your rest ends, a <b>Rest is over</b> alert arrives, even with the phone locked. It needs a connection.</li></ol>" +
      '<p class="muted">Tapped <b>Hide</b>, or closed the app? Your workout is kept on that device. Open Workouts and tap <b>Continue</b>. <b>Progress</b> and <b>Calendar</b> show your weekly totals and the days you trained.</p></div></div>',
  );
}

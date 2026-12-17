G='https://github.com/azizelwahab/'
ico="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230c313d'/%3E%3Ctext x='32' y='42' font-size='27' font-weight='900' fill='%23f6f2e8' text-anchor='middle' font-family='sans-serif'%3EAE%3C/text%3E%3Ccircle cx='53' cy='48' r='5' fill='%23ff7c52'/%3E%3C/svg%3E"
P=[
 dict(id='uptime',name='Uptime Monitor',ink='uptime',alt='Pen drawing of the Uptime Monitor district: a server hall, a control tower and a wall showing a heartbeat',solves='Tells you a website is down, without panicking over one bad request.',
  stack='Node.js, Express, PostgreSQL, MongoDB, Redis, BullMQ, Docker',demo='Try the demo',repo=G+'Uptime-Monitor',shot=('img/uptime.webp','Uptime Monitor dashboard in the demo, with sample monitors'),
  problem='Sites fail quietly. But a single failed request proves nothing, so alerting on every one teaches people to ignore the alerts.',
  goal='Check each site on schedule, open an incident only after three failures in a row, and make sure the owner hears about it once.',
  feats=['Website checks and heartbeats, where your own job reports in and silence is the alarm','Email and signed webhook alerts, for failure and recovery','Sign-in with refresh tokens that are replaced on every use. Reusing an old one ends the whole session','Hourly summaries, so history stays readable after raw checks expire at 30 days'],
  dec=[('Two databases, two jobs','PostgreSQL owns accounts, settings and incidents, where mistakes matter. MongoDB takes the steady stream of check results and deletes them after 30 days.'),('The alert is saved with the incident','Both are written in one transaction. A crash in between can’t leave an incident that nobody is told about.'),('The address is checked, not just the URL','A monitor could be aimed at a private server. The worker checks the real IP before connecting, and again after every redirect.')],
  test='Unit tests, plus integration tests that use real PostgreSQL, MongoDB and Redis. One stops a worker halfway through a check and confirms the job is recovered. Linting, tests and a dependency audit run on every push.',
  limit='<strong>Alerts can be lost in a long delivery outage.</strong> The sender gives up after four tries. I have tested a fix, but it is not merged. The project runs locally in Docker and isn’t hosted for public use.'),
 dict(id='safeops',name='SafeOps',ink='safeops',alt='Pen drawing of the SafeOps district: an office, a workshop and four signs that show the steps',solves='Keeps a safety hazard from being reported and then forgotten.',
  stack='Node.js, Express, PostgreSQL, Prisma, JWT, Zod',demo='Try the demo',repo=G+'SafeOps-Public',shot=('img/safeops.webp','SafeOps dashboard in the demo, with sample hazards'),
  problem='Hazard reports get lost in messages. Nobody is sure who owns the fix, or whether it was ever checked.',
  goal='Give every hazard an owner, a risk level and a second person who confirms the fix.',
  feats=['Three roles: employee, safety officer and administrator','Risk scored by likelihood and severity, with every revision kept','Corrective actions that can be sent back with a reason','An audit log written in the same transaction as each change'],
  dec=[('Nobody checks their own work','The server refuses a verification from the assignee or the person who submitted it.'),('Every query is tied to an organization','Another organization’s record looks like it doesn’t exist, rather than “forbidden”.'),('A version check stops silent overwrites','If someone else changed the record first, the save is refused and you reload.')],
  test='The repository documents 158 passing tests, 93 of them against a real PostgreSQL database.',
  limit='It has not been deployed for public use. The demo on this site is a browser simulation of the workflow.'),
 dict(id='skycast',name='SkyCast',ink='skycast',alt='Pen drawing of the SkyCast district: an observatory, a radar tower and a weather board',solves='Turns a city name into a forecast, and says so when it can’t.',
  stack='Node.js, Express, Open-Meteo, plain JavaScript',demo='Try the demo',repo=G+'SkyCast',shot=('img/skycast.webp','SkyCast weather dashboard in the demo'),
  problem='An app that depends on someone else’s API breaks when that API is slow, down or sends nonsense.',
  goal='Keep working through short failures, and never show made-up weather as real.',
  feats=['Current weather, the next 12 hours and 7 days','City search and browser location, with a message for each permission problem','Saved places, checked and de-duplicated','Charts with descriptions for screen readers'],
  dec=[('A small server in the middle','It gives one place to validate input, share cached answers and limit abuse.'),('Old data beats an error page','If a refresh fails, visitors get the last good forecast. It still needs a firm age limit for long outages.'),('One call, many visitors','Identical requests at the same moment share a single call to the weather service.')],
  test='36 automated tests cover the API, validation, caching, rate limits and upstream failures, using a fake weather service.',
  limit='The cache and rate limits live in memory, so they reset on restart and aren’t shared between servers. There are no browser-level tests yet.'),
 dict(id='budgify',name='Budgify',ink='budgify',alt='Pen drawing of the Budgify district: an event tent, a stage, market stalls and stacks of coins',solves='Puts an event’s budget, vendors and bookings in one desktop app.',
  stack='Java, Swing, no outside libraries',demo='See the screenshots',repo=G+'Budgify',shot=('img/budgify-events.webp','Budgify’s event list, with a budget bar for each event'),
  problem='Planning an event means tracking costs in one place and vendors in another, and finding out too late that the money is gone.',
  goal='Show what’s left before each booking, and stop clashes before they happen.',
  feats=['Separate screens for planners, vendors and an administrator','Budget bars and warnings by category','Vendor calendars with blocked dates','Chat, ratings, and PDF receipts for simulated payments'],
  dec=[('Rules live outside the screens','Booking, cancelling and rating go through one class, so every window follows the same rules.'),('Each problem has its own exception','“Over budget” and “date taken” need different answers, so they are different types.'),('Saving can’t corrupt the file','Data goes to a temporary file first, then replaces the old one in a single step.')],
  test='The repository has no automated tests yet. That’s the first thing I would add.',
  limit='Data is stored in local files with Java serialization, which suits one computer. A shared version would need a database. Payments are simulated.'),
 dict(id='pixelquest',name='PixelQuest 3D',ink='pixel',alt='Pen drawing of the PixelQuest district: a ruined castle gate with a portal, and a sword in a stone',solves='A fantasy action game I’m building in Unity.',
  stack='Unity, C#, WebGL',demo='Play the early playtest',repo='https://azizelwahab.itch.io/pixelquest-3d-phoenix-playtest',shot=('img/pixelquest.webp','Cover art for PixelQuest 3D, not gameplay'),
  problem='A game has input, state, rules and performance all working at once, so a small change in one place can break another.',
  goal='Put a small playable version online early, then build on it.',
  feats=['Sword and bow combat','First-person and third-person cameras','Enemies that react to the player','Runs in a browser, no install'],
  dec=[('Playable early, in a browser','A link gets more feedback than a download.'),('Hosted on itch.io','The game can be updated without touching this website.'),('Loaded only when asked','The files are large, so nothing downloads until you press Play.')],
  test='Checked by playing builds in the browser. I have no measured performance figures to share yet.',
  limit='This is an early playtest, not a finished game. The planned levels and bosses aren’t all built. It’s made with AI assistance, which its itch.io page also states.'),
]
def case(p,i):
    link='Open on itch.io' if p['id']=='pixelquest' else 'Read the code'
    feats=''.join(f'<li>{f}</li>' for f in p['feats']); dec=''.join(f'<div><h5>{a}</h5><p>{b}</p></div>' for a,b in p['dec'])
    more=f'''<div class="dec"><h4>Decisions that mattered</h4><div class="three">{dec}</div></div>
        <div class="two"><div><h4>What it does</h4><ul class="feats">{feats}</ul></div><figure><img src="{p['shot'][0]}" alt="{p['shot'][1]}" loading="lazy" width="1200" height="750"><figcaption>{p['shot'][1]}</figcaption></figure></div>'''
    if i: more=f'<details><summary>Decisions and features</summary>{more}</details>'
    return f'''
    <article class="case" id="{p['id']}" data-p="{p['id']}" aria-labelledby="h-{p['id']}">
      <div class="head">
        <div class="say"><h3 id="h-{p['id']}">{p['name']}</h3><p class="lead">{p['solves']}</p><p class="stack"><span>Built with</span> {p['stack']}</p>
          <div class="acts"><button class="btn" type="button" data-open="{p['id']}">{p['demo']}</button><a class="txt" href="{p['repo']}" target="_blank" rel="noopener noreferrer">{link}</a><a class="txt" href="#how" data-arch="{p['id']}">How it works</a></div></div>
        <img class="ink" src="img/ink/{p['ink']}.webp" alt="{p['alt']}" width="1200" height="750" {'fetchpriority="low"' if not i else 'loading="lazy"'}>
      </div>
      <div class="body">
        <div class="two"><div><h4>The problem</h4><p>{p['problem']}</p></div><div><h4>The goal</h4><p>{p['goal']}</p></div></div>
        {more}
        <div class="two truth"><div><h4>How it was tested</h4><p>{p['test']}</p></div><div class="limit"><h4>Current limits</h4><p>{p['limit']}</p></div></div>
      </div>
    </article>'''
SK=[('Core backend',[('JavaScript','Uptime Monitor, SafeOps, SkyCast'),('Node.js','Uptime Monitor, SafeOps, SkyCast'),('Express','Uptime Monitor, SafeOps, SkyCast'),('REST APIs','Uptime Monitor, SafeOps, SkyCast'),('PostgreSQL','Uptime Monitor, SafeOps')]),
('Data and infrastructure',[('Redis','Uptime Monitor'),('BullMQ','Uptime Monitor'),('MongoDB','Uptime Monitor'),('Prisma','SafeOps'),('Docker','Uptime Monitor')]),
('Tools',[('Git and GitHub','Every project'),('Automated tests','Jest, and Node’s own test runner'),('Postman','Testing APIs by hand'),('VS Code','Editing and debugging')]),
('Also used',[('Java','Budgify'),('C# and Unity','PixelQuest 3D'),('HTML and CSS','SkyCast, SafeOps and this site'),('React','Uptime Monitor’s dashboard'),('Python','Foundations only')])]
sk=''.join(f'<div><h3>{g}</h3><dl>'+''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a,b in L)+'</dl></div>' for g,L in SK)
html=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Aziz El Wahab, backend development: projects and experience</title>
<meta name="description" content="Aziz El Wahab, a computer science student at Bahria University in Karachi, seeking a paid backend development internship. Five projects with architecture, decisions, tests and limits.">
<meta name="theme-color" content="#f7f2e6">
<link rel="canonical" href="https://azizelwahab.github.io/professional.html">
<meta property="og:title" content="Aziz El Wahab: backend projects">
<meta property="og:description" content="Computer science student seeking a paid backend development internship. Five projects, with how they work and where they fall short.">
<meta property="og:type" content="website"><meta property="og:url" content="https://azizelwahab.github.io/professional.html">
<meta property="og:image" content="https://azizelwahab.github.io/img/gate/share.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{ico}">
<link rel="preload" as="font" type="font/woff2" href="img/figtree.woff2" crossorigin>
<link rel="stylesheet" href="pro.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header>
  <div class="bar"><a id="brand" href="#top" aria-label="Aziz El Wahab, back to top"><b>AE<i>.</i></b><span>Aziz El Wahab</span></a>
  <a class="switch" href="./">Switch experience</a>
  <button id="menu" type="button" aria-expanded="false" aria-controls="links">Menu</button>
  <nav id="links" aria-label="Main"><a href="#work">Projects</a><a href="#how">Architecture</a><a href="#stack">Skills</a><a href="#about">Experience</a><a href="#contact">Contact</a><a class="cv" href="Aziz_El_Wahab_CV.pdf" download>Download CV</a></nav></div>
</header>
<main id="main">
  <section class="hero" id="top">
    <div class="wrap">
      <h1>Aziz El Wahab</h1>
      <p class="role">Computer science student, seeking a paid backend development internship</p>
      <p class="intro">I build backend projects around one question: what happens when something fails? That means APIs, databases, queues, and the parts that keep them honest when a check times out or a service goes down.</p>
      <div class="acts"><a class="btn" href="#work">See the projects</a><a class="btn quiet" href="Aziz_El_Wahab_CV.pdf" download>Download CV</a><a class="txt" href="mailto:azizelwahab@gmail.com">Email me</a></div>
      <dl class="facts"><div><dt>Studying</dt><dd>BS Computer Science, Bahria University</dd></div><div><dt>Working</dt><dd>Vendor operations</dd></div><div><dt>Based in</dt><dd>Karachi, Pakistan</dd></div></dl>
    </div>
    <img class="heroart" src="img/ink/uptime.webp" alt="" width="1200" height="750" fetchpriority="high">
  </section>

  <section class="wrap" id="work" aria-labelledby="workT">
    <div class="sec"><h2 id="workT">Projects</h2><p>Five projects, each with the reasoning behind it and what it can’t do yet. The demos run in your browser. Uptime Monitor and SafeOps use sample data, and SkyCast asks for real weather first.</p></div>
    <ul class="jump" aria-label="Jump to a project">{''.join(f'<li><a href="#{p["id"]}" data-p="{p["id"]}">{p["name"]}</a></li>' for p in P)}</ul>{''.join(case(p,i) for i,p in enumerate(P))}
  </section>

  <section id="how" aria-labelledby="howT"><div class="wrap">
    <div class="sec"><h2 id="howT">How each one works</h2><p>Pick a project, then a step. Each one shows what happens, what goes wrong there, and the file that does it.</p></div>
    <div class="arch"><div id="archTabs" role="tablist" aria-label="Project"></div>
      <div id="archPanel" role="tabpanel"><h3 id="archTitle"></h3><ol id="archSteps"></ol>
        <div id="archCard" aria-live="polite"><h4 id="stepName"></h4><div><h5>What happens</h5><p id="stepDoes"></p></div><div class="fails"><h5>If it goes wrong here</h5><p id="stepFails"></p></div><div><h5>Where to look</h5><p><a id="stepCode" target="_blank" rel="noopener noreferrer"></a><span id="stepNone" hidden>The game’s source isn’t public.</span></p></div></div></div></div>
    <noscript><p>This explorer needs JavaScript. Each project’s repository has the same detail.</p></noscript>
  </div></section>

  <section class="wrap" id="stack" aria-labelledby="stackT">
    <div class="sec"><h2 id="stackT">Skills, and where I used them</h2><p>I’m still learning most of these. The project beside each one is where you can check how I’ve used it.</p></div>
    <div class="skills">{sk}</div>
  </section>

  <section id="about" aria-labelledby="aboutT"><div class="wrap">
    <div class="sec"><h2 id="aboutT">Experience and education</h2></div>
    <ol class="path">
      <li><p class="when">Jul 2026 to now</p><div><h3>Vendor Operations Executive</h3><p>I investigate merchant, delivery and refund issues, coordinate with operations and support teams, and follow escalations until they’re resolved.</p></div></li>
      <li><p class="when">2026 to 2030, expected</p><div><h3>BS Computer Science, Bahria University</h3><p>Programming foundations and object-oriented design. Budgify began as an object-oriented programming project.</p></div></li>
      <li><p class="when">Finishing Jan 2027, expected</p><div><h3>Backend Development Course, Bano Qabil</h3><p>In progress, alongside the projects on this page.</p></div></li>
    </ol>
    <h3 class="bridgeT">How operations work shows up in these projects</h3>
    <div class="bridge"><div><p class="from">One complaint isn’t proof of a fault. You check again before you escalate.</p><p>So Uptime Monitor waits for three failures in a row.</p></div><div><p class="from">A case without an owner doesn’t get fixed.</p><p>So every corrective action in SafeOps has one, and someone else confirms it.</p></div><div><p class="from">When a system is down, people would rather hear it plainly.</p><p>So the SkyCast demo labels sample data instead of passing it off as live.</p></div></div>
  </div></section>

  <section class="wrap" id="process" aria-labelledby="procT"><div class="plain"><h2 id="procT">How I work</h2><div><p>I use AI coding tools for much of the implementation. I set the requirements, make the design decisions, review the changes, debug, and check that the result does what it should.</p><p>I’m working on writing and debugging more of it on my own. An internship with experienced engineers is the best way I know to get there faster.</p></div></div></section>

  <section id="contact" aria-labelledby="conT"><div class="wrap">
    <h2 id="conT">Hiring a backend intern?</h2><p>I’m looking for a paid internship, remote or in Karachi, where I can learn from experienced engineers and do careful, useful work.</p>
    <div class="acts"><a class="btn" href="mailto:azizelwahab@gmail.com">azizelwahab@gmail.com</a><a class="txt" href="https://www.linkedin.com/in/aziz-el-wahab-8932a9297/" target="_blank" rel="noopener noreferrer">LinkedIn</a><a class="txt" href="https://github.com/azizelwahab" target="_blank" rel="noopener noreferrer">GitHub</a><a class="txt" href="Aziz_El_Wahab_CV.pdf" download>Download CV</a></div>
  </div></section>
</main>
<footer><div class="wrap"><a href="explore-3d.html">Explore the same projects in 3D</a><a href="./">Switch experience</a><a href="classic.html">Classic site</a><a href="#top">Back to top</a></div></footer>
<dialog id="demo" aria-labelledby="demoName"><div class="dbar"><div><h2 id="demoName"></h2><p id="demoNote"></p></div><a id="demoLink" target="_blank" rel="noopener noreferrer">Code</a><button id="demoStop" type="button" hidden>Stop game</button><button id="demoFull" type="button">Full screen</button><button id="demoClose" type="button">Close</button></div><div id="demoBody"></div></dialog>
<script src="main.js" defer></script>
</body>
</html>
'''
open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'../../professional.html'),'w').write(html)

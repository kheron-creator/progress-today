/** Create: pick a voice, write your words and make a track. */
export function CreateScreen() {
  return (
    <main className="cp">
      <header className="top">
        <a href="/memo-pad" className="brand">
          <img src="/memo-pad/favicon-64.png" alt="" />
          <span><b>MemoPad</b><i>Did you get the message?</i></span>
        </a>
        <nav className="tabs">
          <a href="/memo-pad">Home</a>
          <a href="/memo-pad/create" className="on">Create</a>
          <a href="/memo-pad/reader">Reader</a>
          <a href="/memo-pad/mix">Play</a>
        </nav>
      </header>
      <h1>Create your affirmations</h1>
      <p className="sub">Pick a voice, write your words, send it to MemoPad. Add a beat there, any time.</p>
      <section className="step">
        <h2><b>1</b> Voice</h2>
        <div className="chips" id="vMode">
          <button data-v="ai" className="on">AI voices</button>{" "}
          <button data-v="rec">Record</button>{" "}
          <button data-v="file">Upload</button>
        </div>
        <div className="vp" data-p="ai">
          <div className="chips small" id="vFilter">
            <button data-f="all" className="on">All</button>
            <button data-f="el">Natural</button>
            <button data-f="free">Free</button>{" "}
            <button data-f="british">British</button>
            <button data-f="american">American</button>
            <button data-f="female">Female</button>
            <button data-f="male">Male</button>
          </div>
          <div className="vgrid" id="vGrid" />
          <select id="voice" hidden aria-hidden />
          <p className="hint" id="voiceHint" />
        </div>
        <div className="vp" data-p="rec" hidden>
          <div className="row">
            <button id="recBtn" className="ghost">● Start recording</button>
            <span className="hint" id="recInfo">Read your words out loud in one go.</span>
          </div>
        </div>
        <div className="vp" data-p="file" hidden>
          <div className="row">
            <input id="voiceFile" type="file" accept="audio/*" />
            <span className="hint" id="voiceFileInfo" />
          </div>
        </div>
      </section>
      <section className="step">
        <h2><b>2</b> Words</h2>
        <div className="editor">
          <button className="vpill" id="vPill" type="button">
            <i className="orb" id="vPillOrb" />
            <span id="vPillName">George</span>
          </button>{" "}
          <textarea
            id="text"
            rows={8}
            spellCheck={true}
            placeholder="One affirmation per line. Write your own, or let MemoPad write some for you below."
          />
          <p className="hint" id="count" />
          <div className="row">
            <label className="ghost btn">
              <input id="docFile" type="file" hidden />
              Upload your affirmations (Word, PDF or text)
            </label>
            <span className="hint" id="docInfo" role="status" />
          </div>
        </div>
        <details className="wfm" id="wfm">
          <summary>✦ Write for me <small>you choose, MemoPad writes</small></summary>
          <label className="fl">
            What do you want?
            <input
              id="goal"
              type="text"
              placeholder="e.g. speak up with confidence at work"
              autoComplete="off"
              maxLength={300}
            />
          </label>{" "}
          <label className="fl">
            Why does it matter to you?{" "}
            <i>optional</i>
            <input
              id="why"
              type="text"
              placeholder="e.g. so I can grow my business and provide for my family"
              autoComplete="off"
              maxLength={300}
            />
          </label>
          <p className="fq">Life areas <i>pick any</i></p>
          <div className="chips small multi" id="areas">
            <button data-a="Mentally">Mind</button>
            <button data-a="Emotionally">Emotions</button>
            <button data-a="Professionally" className="on">Work</button>
            <button data-a="Physically">Body</button>
            <button data-a="Socially">Friends</button>
            <button data-a="Romantically">Love</button>
            <button data-a="Spiritually">Faith</button>
            <button data-a="Financially">Money</button>
          </div>
          <p className="fq">Say it as</p>
          <div className="chips small" id="person">
            <button data-p="i" className="on">I am…</button>
            <button data-p="you">You are…</button>
            <button data-p="mix">A mix</button>
          </div>
          <p className="fq">How should it feel?</p>
          <div className="chips small" id="tone">
            <button data-t="calm and steady" className="on">Calm</button>
            <button data-t="bold and powerful">Bold</button>
            <button data-t="soft and gentle">Gentle</button>
            <button data-t="faith-filled and grateful">Faith-filled</button>
            <button data-t="playful and joyful">Playful</button>
          </div>
          <p className="fq">How many lines?</p>
          <div className="chips small" id="howMany">
            <button data-n="10">10</button>
            <button data-n="25" className="on">25</button>
            <button data-n="50">50</button>
            <button data-n="100">100</button>
            <button data-n="500">500 <small>10 chapters</small></button>
          </div>
          <div className="row">
            <input
              id="who"
              type="text"
              placeholder="Your first name (optional)"
              autoComplete="given-name"
              maxLength={40}
            />{" "}
            <select id="nameWhere" aria-label="Where your name goes" defaultValue="often">
              <option value="ends">Name at the start and end</option>
              <option value="often">Name about every 10 lines</option>
              <option value="none">Leave my name out</option>
            </select>
          </div>
          <label className="fl">
            Words or ideas to include{" "}
            <i>optional</i>
            <input
              id="include"
              type="text"
              placeholder="e.g. discipline, my children, Progress Today"
              autoComplete="off"
              maxLength={200}
            />
          </label>
          <div className="row">
            <button id="write" className="go small">✦ Write for me</button>{" "}
            <select id="writeMode" aria-label="Replace or add">
              <option value="replace">Replace my words</option>
              <option value="add">Add to my words</option>
            </select>
          </div>
          <p className="hint" id="writeInfo">
            Tap 🎤 to speak any answer instead of typing. You can edit, delete or reorder any line in the box above afterwards.
          </p>
        </details>
        <div className="row opts" id="aiOpts">
          <button id="playNow" className="go small" type="button">▶ Play now</button>{" "}
          <label>
            Say each line{" "}
            <select id="rep">
              <option value="1">once</option>
              <option value="2">twice</option>
              <option value="3">3 times</option>
            </select>
          </label>{" "}
          <label>
            Pace{" "}
            <select id="pace" defaultValue="1">
              <option value="0.85">slow</option>
              <option value="1">steady</option>
              <option value="1.1">upbeat</option>
            </select>
          </label>{" "}
          <label>
            Pause{" "}
            <select id="gap" defaultValue="3">
              <option value="1.5">short</option>
              <option value="3">medium</option>
              <option value="5">long</option>
            </select>
          </label>
        </div>
      </section>
      <section className="step">
        <h2><b>3</b> Music <small className="opt">optional</small></h2>
        <div className="moods" id="mMode">
          <button data-m="none" className="on m-none"><b>Voice only</b><small>add a beat later</small></button>{" "}
          <button data-m="ai" className="m-ai"><b>AI beat</b><small>describe it</small></button>{" "}
          <button data-m="calm" className="m-calm"><b>Calm</b><small>soft pads</small></button>{" "}
          <button data-m="warm" className="m-warm"><b>Warm</b><small>gentle keys</small></button>{" "}
          <button data-m="bright" className="m-bright"><b>Bright</b><small>uplifting</small></button>{" "}
          <button data-m="file" className="m-file"><b>My beat</b><small>upload a file</small></button>
        </div>
        <div id="aiRow" hidden>
          <div className="chips small" id="aiPresets">
            <button data-p="Lofi hip hop, warm Rhodes keys, vinyl crackle, soft boom bap drums, 80 bpm">
              Lofi keys
            </button>{" "}
            <button data-p="Lofi hip hop, mellow jazzy guitar, soft rain sounds, brushed drums, 75 bpm">
              Lofi guitar
            </button>{" "}
            <button data-p="Lofi piano, slow and dreamy, light tape hiss, very soft drums, 70 bpm">Lofi piano</button>{" "}
            <button data-p="Soulful neo soul chords, warm bass, gentle groove, 85 bpm">Soulful</button>{" "}
            <button data-p="Ambient pads, slow and spacious, no drums, peaceful">Ambient</button>
          </div>
          <div className="row">
            <input
              id="aiPrompt"
              type="text"
              maxLength={300}
              placeholder="Or describe your own, e.g. lofi with soft flute and rain"
              autoComplete="off"
            />{" "}
            <button id="aiMake" className="ghost grad-text">✦ Make my beat</button>
          </div>
          <p className="hint" id="aiInfo">
            Sign in to MemoPad to make an AI beat. It takes about a minute and loops under your voice.
          </p>
          <div className="row" id="aiSaveRow" hidden>
            <button id="aiSave" className="go small">Send this beat to my MemoPad</button>
            <a id="aiOpen" className="ghost btn" hidden>Open it in MemoPad ↗</a>
          </div>
        </div>
        <div className="row" id="mFileRow" hidden>
          <input id="musicFile" type="file" accept="audio/*" />
          <span className="hint">Any track you have the rights to, e.g. one you made on Suno. It loops to fit.</span>
        </div>
        <div className="row">
          <label className="vol">Music <input id="mVol" type="range" min="0" max="100" defaultValue="35" /></label>{" "}
          <button id="mPrev" className="ghost">▶ Preview</button>
        </div>
        <p className="hint">
          Easiest: keep{" "}
          <b>Voice only</b>
          , send it to MemoPad, then tap{" "}
          <b>♪ Add a beat</b>{" "}
          there to try any beat under it.
        </p>
      </section>
      <section className="step">
        <h2><b>4</b> Make it</h2>
        <input id="title" type="text" placeholder="Name your track" autoComplete="off" />{" "}
        <button id="make" className="go">MAKE MY TRACK</button>
        <div className="bar" id="bar" hidden><i /></div>
        <p className="hint" id="msg" />
        <div id="out" hidden>
          <audio id="player" controls playsInline />
          <div className="row">
            <label className="pub">
              <input id="acap" type="checkbox" defaultChecked />{" "}
              Save voice only (a cappella), so I can pick any beat under it on the main page
            </label>
          </div>
          <div className="row">
            <label className="pub"><input id="pub" type="checkbox" /> Public (anyone with the link can listen)</label>
          </div>
          <div className="row">
            <button id="save" className="go small">Send to my MemoPad</button>
            <a id="openSaved" className="go small btn" hidden>Open it in MemoPad ↗</a>
            <a id="dl" className="ghost btn" download>Download MP3</a>
            <a href="/memo-pad" className="ghost btn">Open MemoPad</a>
          </div>
        </div>
      </section>
      <footer><b>MemoPad</b> by Progress Today · Did you get the message?</footer>
    </main>
  );
}

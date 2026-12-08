/* All the demo's data and notes. Edit the text here. */
window.Content = {
  /* Working name. Check it isn't taken before publishing. */
  brand: 'Wayly',

  demoCode: '123456',

  /* Used only when someone jumps ahead in the demo. */
  sample: { dob: '08061990', iso: 'PL', phone: '512345678', email: 'anna@example.com' },

  popularCountries: ['PL', 'GB', 'DE', 'LT', 'UA'],

  /* [ISO code, English name, local name]. A sample list, not every country. */
  countries: [
    ['AT', 'Austria', 'Österreich'], ['BE', 'Belgium', 'België / Belgique'], ['BG', 'Bulgaria', 'България'],
    ['HR', 'Croatia', 'Hrvatska'], ['CY', 'Cyprus', 'Κύπρος'], ['CZ', 'Czechia', 'Česko'],
    ['DK', 'Denmark', 'Danmark'], ['EE', 'Estonia', 'Eesti'], ['FI', 'Finland', 'Suomi'],
    ['FR', 'France', 'France'], ['DE', 'Germany', 'Deutschland'], ['GR', 'Greece', 'Ελλάδα'],
    ['HU', 'Hungary', 'Magyarország'], ['IE', 'Ireland', 'Éire'], ['IT', 'Italy', 'Italia'],
    ['LV', 'Latvia', 'Latvija'], ['LT', 'Lithuania', 'Lietuva'], ['LU', 'Luxembourg', 'Lëtzebuerg'],
    ['MT', 'Malta', 'Malta'], ['NL', 'Netherlands', 'Nederland'], ['NO', 'Norway', 'Norge'],
    ['PL', 'Poland', 'Polska'], ['PT', 'Portugal', 'Portugal'], ['RO', 'Romania', 'România'],
    ['SK', 'Slovakia', 'Slovensko'], ['SI', 'Slovenia', 'Slovenija'], ['ES', 'Spain', 'España'],
    ['SE', 'Sweden', 'Sverige'], ['CH', 'Switzerland', 'Schweiz / Suisse'], ['TR', 'Turkey', 'Türkiye'],
    ['UA', 'Ukraine', 'Україна'], ['GB', 'United Kingdom', 'United Kingdom'],
  ],

  workOptions: ['Employed', 'Self-employed', 'Retired', 'Student', 'Unemployed'],

  pepOptions: [
    ['No', 'No'],
    ['Yes', "I hold a prominent political position, or I'm closely connected to someone who does (through family or work)"],
  ],

  /* now: current flow. changed: the difference. look: what to notice. check: idea to test. */
  notes: {
    welcome: {
      name: 'Start',
      changed: [
        'I went through your iOS sign-up on 27 November 2026, then rebuilt a few steps the way I would test them.',
        'It runs as one flow. These notes change with each screen and compare it with your current flow.',
      ],
      changedTitle: 'About this demo',
      look: [
        'The brand is made up. No texts or emails go out, and nothing you type is sent or saved. Please use made-up details.',
        'I only walked through it once, and I have no access to your data. Each idea comes with something to check.',
      ],
      lookTitle: 'Before you start',
      review: 'Also: your live app after sign-up',
    },
    dob: {
      name: 'Date of birth',
      now: ['Typing 86 as the day gave an error about the year. The under-18 check worked well.'],
      changed: [
        'The date completes itself. Type 8 and you get 08. Type 6 and you get 06.',
        "Days and months that don't exist can't be typed. Errors say which part is wrong.",
        'Age is checked against today’s date, to the exact day.',
      ],
      look: ['Type 8, 6, 1990. Then clear it and type 31, 2.'],
      check: 'Fewer date errors and less time on this step. I’d compare the error rate, corrections and time on step.',
    },
    phone: {
      name: 'Phone number',
      now: [
        'A 10-digit number after +48 was accepted. Continue went straight to the code screen.',
        'Earlier, in the country of residence list, searching for “Poland” in the Polish app found nothing.',
      ],
      changed: [
        'The number is formatted as you type. Its length, format and type are checked for the chosen country.',
        'You confirm the number before a text goes out.',
        'Countries show their English and local names. You can search by either name, country code or dialling code.',
      ],
      look: [
        'Enter 5123456789 with +48. Then try 512 345 678.',
        'Open the country list and search for Polska, Poland, PL or 48.',
        'This checks the format only. Finding out if a number is in use takes a carrier lookup on the server.',
      ],
      check: 'Fewer texts to wrong numbers. I’d look at failed deliveries, text cost per verified customer and edits on the confirmation step.',
    },
    code: {
      name: 'Text code',
      now: ['After a mistake in the number, the only way out was X. It went back to the welcome screen, so I had to repeat cookies, country and personal details.'],
      changed: [
        'Back and “Change number” both return to the phone number. Everything already entered stays there.',
        'If the number stays the same, the last code still works and no new text goes out.',
        'New numbers and resends share one limit, five texts in this demo.',
      ],
      look: [
        'Tap “Change number” and edit a digit. Then go back once more. The date of birth is still there.',
        'If X is there to slow down bots, a bot can also close the flow and start again. I’d put limits per device, IP and number range on the server, and count number changes too. The limit here is only simulated.',
      ],
      check: 'More customers recover from a wrong number. I’d compare exits and restarts here, time to a verified phone and texts per verified customer.',
    },
    email: {
      name: 'Email',
      now: ['A space after the address blocked Continue, with no explanation. A temporary inbox address with a mistyped ending was accepted.'],
      changed: [
        'Spaces before and after the address are removed.',
        'Continue always responds. If something is wrong, the message says what to fix.',
        'Likely typos get a suggestion. Temporary inboxes get a warning, not a block.',
      ],
      look: ['Add a space after an address. Then try anna@gmail.con and anna@yopmail.co.'],
      check: 'Fewer customers stuck here and fewer wrong addresses. I’d look at exits, accepted suggestions and bounced emails.',
    },
    confirm: {
      name: 'Confirm email',
      now: ['I didn’t see a step to check the address. Email verification came later, from a banner on the home screen.'],
      changed: [
        'One quick look at the address before moving on.',
        '“Change email” goes back with the address still filled in.',
      ],
      look: ['This can catch mistakes that a format check can’t, like a wrong letter in a name. It doesn’t replace the email code.'],
      check: 'Fewer wrong addresses, at the cost of one extra tap. I’d compare edits here, bounced emails and drop-off.',
    },
    intro: {
      name: 'Questions intro',
      now: [
        'There is an intro at the start of the survey. It talks about verifying your identity and says it takes under a minute.',
        'The survey took me about 4 minutes. I was taking screenshots along the way, so that isn’t a benchmark.',
      ],
      changed: [
        'The intro comes right before the employment question.',
        'It says how many questions there are, how long they take and why we ask.',
      ],
      look: ['This demo has two questions. In the full survey, the number and time should come from the real flow and real completion times.'],
      check: 'Fewer exits at the start of the survey. I’d compare how many people answer the first question, how many finish and the median time.',
    },
    work: {
      name: 'Employment',
      now: ['Each answer takes two taps: choose it, then Continue.'],
      changed: [
        'One tap saves the answer and moves on.',
        'When you go back, your earlier answer is highlighted.',
        'The question is short and direct, and so are the answers.',
      ],
      look: [
        'Choose an answer, then go back.',
        'Answer order is a deliberate choice. It can follow how often customers pick each answer, or its score. The order here is only an example.',
      ],
      check: 'Less time per question. I’d compare time per question, changed answers and survey completion.',
    },
    pep: {
      name: 'Political exposure',
      now: ['The question uses the formal term. Saying yes opens a free-text box that needs at least 15 characters.'],
      changed: [
        'The question uses everyday words. The definition is one tap away.',
        '“No” comes first. Saying yes opens one follow-up question with examples, to catch accidental answers.',
        'Both answers in the follow-up lead straight to the next step. There is no free-text box at this point.',
      ],
      look: [
        'Open “Who is a PEP?”. Then choose the second answer.',
        'In the follow-up, “No, I haven’t” is the more visible button. It changes the answer to “No” and goes straight to the next step, so a wrong tap doesn’t send anyone back to the question.',
        'Compliance would need to approve the wording, the time period and how relatives and close associates are handled. This demo uses 2 years. Your current screen says 12 months.',
      ],
      check: 'Fewer accidental declarations without missing real ones. I’d compare declarations cleared after review with matches found by screening among people who said no.',
    },
    identity: {
      name: 'Verify identity',
      now: ['After the survey I saw a notification request, then the home screen. I didn’t see a prompt to verify my identity. I have no record of the steps after starting a transfer, so it may come there.'],
      changed: [
        'The prompt comes right after the questions.',
        'It says what to prepare and why it’s needed.',
        'You can do it later. It stays as the next step on the account screen.',
        'During the check, you can see each stage. The result then opens by itself.',
      ],
      look: [
        'Tap “Verify identity” and watch the check. The document and selfie steps are skipped. The check is simulated and takes about 5 seconds.',
        'A real check can take longer. Customers would need to be able to leave, come back and get a notification when it’s done.',
        'To see the reminder, restart the demo and choose “Do it later” at this step.',
      ],
      check: 'Less time from sign-up to first transfer. I’d compare how many start the check in the same session, time to verified and first transfers.',
    },
    status: {
      name: 'Account status',
      now: ['The home screen showed a transfer calculator and a banner to verify my email. I didn’t see an identity step or overall progress.'],
      changed: [
        'One place shows what’s done, what’s being checked and what comes next.',
        'If identity isn’t verified yet, that is the main action.',
      ],
      look: ['Go back and answer yes to the political exposure question. The account then goes to extra review and isn’t shown as ready.'],
      check: 'More customers finish verification, with fewer “what’s happening?” contacts. I’d compare returns to verification and support contacts about status.',
      review: 'Next: what happened after sign-up in your live app',
    },
  },
};

Help me set up Firebase Analytics for my Android game. Work in the tab where I am signed in to https://console.firebase.google.com. Talk to me in Romanian. Names in Firebase stay in English, exactly as written here.

RULES
- Go step by step and tell me briefly what you finished after each step.
- If you are signed out, or see a password, a code or an identity check, stop and let me do it.
- Never accept terms or tick legal declarations for me. Show me what they say and wait: I tick them.
- Stay on the free Spark plan. Never add a billing account or upgrade.
- Do not change any of my other Firebase projects, Analytics properties or apps (for example Lost Light).
- If a project for this game already exists, continue with it instead of creating a second one.
- If the page looks different or something is not covered here, ask me. Do not guess.

STEP 1. PROJECT
1. Create a Firebase project named: Synergy Corporate Tycoon
2. Turn Google Analytics on. Create a new Analytics account for it named: Synergy Corporate Tycoon. If I already have an Analytics account for my games, ask me which one to use.
3. Country: Romania. Time zone: Romania. Currency: ask me.
4. Data sharing settings: show me the options and let me choose.
5. If it offers Gemini or other AI features, leave them off.

STEP 2. ANDROID APP
1. Add an Android app. Package name, exactly: app.synergycorporatetycoon.game
2. Nickname: Synergy Android. Leave the SHA-1 empty.
3. I download google-services.json myself. Tell me when to press the button, and remind me to put it here: C:\Users\Ionut\Desktop\Stuff\Synergy! - idle game\android\app\google-services.json
4. Skip the "Add Firebase SDK" instructions: the code is handled separately. Continue to the console.

STEP 3. ANALYTICS SETTINGS
Open the linked property in Google Analytics (https://analytics.google.com), Admin:
1. Data collection and modification > Data retention: event data 14 months.
2. Google signals: leave it off.

STEP 4. CUSTOM DEFINITIONS
Admin > Data display > Custom definitions. Type the parameter names by hand if they are not in the list yet; the game has not sent any data.

Custom dimensions, scope Event (dimension name = event parameter):
- Career year = career_year
- Rank = rank
- Ad placement = placement
- Ad result = result
- Email bonus = bonus
- Bonus with ad = with_ad
- Department = department
- Role number = role_number
- Tutorial step = tutorial_step

Custom dimensions, scope User (dimension name = user property):
- Current year = current_year
- Current rank = current_rank

Custom metrics, scope Event (metric name = event parameter, unit):
- Active time in year = active_seconds, unit Seconds
- Total time in year = total_hours, unit Hours
- Taps in year = taps, unit Standard

STEP 5. REPORTS
In Explore, create these and save them. They stay empty until the game sends data; if one cannot be created without data, skip it and put it on the final list.
1. "Time per year": free form. Rows: Career year. Values: Event count, Active time in year, Total time in year. Filter: Event name exactly matches year_completed. The average per player is the time divided by the event count.
2. "Where players stop": free form. Rows: Current year. Values: Total users, Active users.
3. "Ads": free form. Rows: Ad placement, then Ad result. Values: Event count, Total users. Filter: Event name exactly matches bonus_ad.
4. "Emails": free form. Rows: Email bonus, then Bonus with ad. Values: Event count. Filter: Event name exactly matches email_claimed.
5. "First session": funnel exploration with the steps first_open, tutorial_step, tutorial_complete, year_completed.
6. "Retention": cohort exploration, first touch, daily, return on any event.

STEP 6. ADMOB LINK, ONLY IF THE GAME IS ALREADY IN MY ADMOB ACCOUNT
Ask me first. The link is made in AdMob (https://apps.admob.com): Apps > this game > App settings > Linked services > Firebase. Link it to the project and Android app from steps 1 and 2.

AT THE END
Give me a short list: the project ID, what is finished, what you skipped and why, and what I still have to do.

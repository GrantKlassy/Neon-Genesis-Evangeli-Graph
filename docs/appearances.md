# TV appearances

Each character's `appearances` array lists the TV episodes in which they appear or speak, once per episode in ascending order. Its length determines node size. Count recordings, flashbacks, visions and Director's Cut scenes in their numbered episode. Exclude previews, dialogue about an absent character and the film episodes 25′ and 26′. [Milestones](milestones.md) track events separately.

## Sources and checks

We extracted speaker names from the script fields of EvaGeeks’ `FGC:Episode NN Cut …` pages for episodes 01–26 in the [March 2014 WikiTeam dump](https://archive.org/details/wiki-wikievageeksorg). We grouped aliases by character and checked the results against the episode guides and character profiles in the [November 2022 EvaWiki archive](https://kdaui.github.io/backups/). We also checked the [literal translation scripts](https://gwern.net/doc/anime/eva/tv/literal-translation/index) for Pen Pen in episodes 07 and 15.

The following cases illustrate how to check silent appearances and mentions.

- [Episode 13, cut 244](https://wiki.evageeks.org/FGC:Episode_13_Cut_244) shows Naoko's notes inside the MAGI. Ritsuko discusses her mother, who first appears in episode 21.
- Kaworu dies in episode 24. [Episode 25, cut 005](https://wiki.evageeks.org/FGC:Episode_25_Cut_005) shows him again in a flashback, so both episodes count.

The totals measure documented appearances. The sources can miss brief silent cameos. When correcting an entry, check the scene or script and update the character's array in `data/nodes/character/`.

const checkTerminology = require('../javascripts/terminology-checker')

function checkTextRules(userText) {
  const unexplainedAcronyms = [];
  const hoStyleIssues = [];
  const govukStyleIssues = [];
  let styleIssueCount = 0;
  // Split the text into sentences
function splitSentences(text, locale = 'en-GB') {
  // Prefer Intl.Segmenter when available
  if (globalThis.Intl?.Segmenter) {
    const seg = new Intl.Segmenter(locale, { granularity: 'sentence' });
    return Array.from(seg.segment(text), s => s.segment.trim()).filter(Boolean);
  }

  // Fallback: protect URLs/emails so dots inside them don't split sentences
  const URL_PATTERN = /https?:\/\/\S+/;
  const EMAIL_PATTERN = /[\w.+-]+@[\w.-]+\.\w{2,}/;

  const SENTENCE_REGEX = new RegExp(
    `(?:${URL_PATTERN.source}|${EMAIL_PATTERN.source}|[^.!?])+(?:[.!?]+|$)`,
    'g'
  );

  const parts = text.match(SENTENCE_REGEX) || [];
  return parts.map(p => p.trim()).filter(Boolean);
}

// === Use the splitter ===
const sentences = splitSentences(userText, 'en-GB');

// Ensure sentences is an array
if (!sentences || sentences.length === 0) {
  return 'no-sentences';
}

// Concatenate sentences into a single string
const concatenatedText = sentences.join('\n');

  //Regex rule set
  const regexPatterns = [
    //HODS Style Rules
    { regex: /(?<![A-Z][a-z]+\s(?:Overseas|Abroad))\b(?:abroad|overseas|Abroad|Overseas)\b(?!\s[A-Z])/g, message: "'Abroad' and 'overseas' can cause confusion. Try to use plain English. For example, use 'apply from outside the UK' or 'working in another country'.", title: "Abroad"},
    { regex: /anti[\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]social/gi, message: "Antisocial should be spelt without hyphens.", title: "Antisocial"},
    { regex: /alter(s|ing|ed|ation)?\b|modif(y(ing)?|ie(s|d)|ication)|switch(es|ed|ing)?/gi, message: "Use change instead of alter, modify or switch.", title: "Alter, switch, modify"},
    { regex: /(register(ing|s|ed)?|(set(s|ting)?\s*up)|(establish(es|ed|ing)?))\s+an\s+account/gi, message: "Use create instead of register or set up when you want people to create an account.", title: "Register/set up" },
    { regex: /(Authorising\sofficer|authorising\sOfficer|Authorising\sOfficer)/g, message: "authorising officer should be lower case.", title: "Authorising officer" },
    { regex: /(epassport|\se\spassport|e[\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]passport)/g , message: "Use biometric passport instead of ePassport when referring to passports with a chip.", title: "ePassport"},
    { regex: /(biometrics\b|biometric\sinformation)/gi , message: "When using biometrics or biometric information in public-facing services, explain what it means first.", title: "Biometrics"},
    { regex: /Biometric\sResidenc(e|ey)\sPermit/g, message: "Spell biometric residence permit in lower case. You can use the acronym BRP after the first mention.", title: "Biometric residence permit"},
    { regex: /Biometric\sResidenc(e|ey)\sCard/g, message: "Spell biometric residence card in lower case. You can use the acronym BRC after the first mention.", title: "Biometric residence card"},
    { regex: /(border\sforce|Border\sforce|border\sForce|BORDER\sFORCE)/g, message: "Capitalise the first letters of Border Force.", title: "Border Force"},
    { regex: /primary\scontrol\spoint|\bPCP\b/gi, message: "Use border control or passport control with the general public rather than 'primary control point' or 'PCP'.", title: "Border control"},
    { regex: /(UK|United\sKingdom|U\.K\.)\s(c|C)itizen/g, message: "Do not use UK citizen. Be specific about which <a href=https://www.gov.uk/types-of-british-nationality>type of nationality</a> you mean.", title: "UK citizen"},
    { regex: /(British|UK|U\.K\.|United\sKingdom)\s(Overseas\sTerritories|overseas\sTerritories|Overseas\sterritories)/g, message: "Write overseas territories in lower case", title: "British overseas territories"},
    { regex: /\bBAME|BME\b/g, message: "In the context of inclusivity, do not use acronyms like 'BAME' or 'BME' - they do not refer to a singular homogenous ethnic group.", title: "BAME/BME"},
    { regex: /business\s(days?|weeks?)/gi, message: "Use working day instead of business day. Consider explaining what you mean by a working day.", title: "Business day"},
    { regex: /(case\swork|case[\u002D\u2013\u2014\u2012\u2015\u2212\uFE58\uFF0D]work)/gi, message: "Spell casework, caseworker or caseworking without a space or hyphen.", title: "Casework"},
    { regex: /(Certificate\sof\ssponsorship|certificate\sof\sSponsorship|Certificate\sof\sSponsorship)/g, message: "Spell certificate of sponsorship in lower case. You can use the acronym CoS after the first full mention.", title: "Certificate of sponsorship"},
    { regex: /(?<!life\sevents\s)verif(y(ing)?|ie(s|d)|ication)/gi, message: "Consider using check instead of verify if you are asking users to check the accuracy of something.", title: "Verify"},
    { regex: /clandestine/gi, message: "Do not refer to people as a clandestine or clandestine entrant. Try to be specific, like 'a person hidden in a vehicle, ship or plane'.", title: "Clandestine"},
    { regex: /(\bclick(ed|s|able)?|\btap\b)/gi, message: "Use select rather than click or tap because not everyone uses a mouse.", title: "Click"},
    { regex: /(Common\sTravel\sarea|Common\stravel\sArea|common\sTravel\sArea|common\stravel\sArea|Common\stravel\sarea|common\stravel\sarea|common\sTravel\sArea|common\sTravel\sarea)/g, message: "Capitalise the initials of Common Travel Area.", title: "Common Travel Area"},
    { regex: /validat(e(s|d)?|ing|ion)/g, message: "Consider using confirm or prove instead of validate if you are asking users to provide additional evidence.", title: "Validate"},
    { regex: /\b(?!(Confirmation of Acceptance for Studies)\b)[cC]onfirmation\s[oO]f\s[aA]cceptance\s[fF]or\s[sS]tudies/g, message: "Spell the initials of Confirmation of Acceptance for Studies in upper case.", title: "Confirmation of Acceptance for Studies"},
    { regex: /\bconsignee/gi, message: "Prefer recipient. If you need to use consignee, use it with recipient. For example, recipient (consignee).", title: "Consignee"},
    { regex: /\bconsignor/gi, message: "Prefer sender. If you need to use consignor, use it with sender. For example, sender (consignor).", title: "Consignor"},
    { regex: /(?<!(absolute|(un)?qualified|exercis((e(d|s)?)|ing)(?:\s+of)?\s+(?:my|her|his|your|their|our|this|that|any|a|such|the))\s)(?<!(statutory|legal|contractual)(?:\s+)?)\bright\b(?!\s+(?:,?\s*)?(?:not\s+)?to\b)(?!\sacross)(?!-to-)/gi, message: "Use correct rather than right.", title: "Correct"},
    { regex: /\bcorrespondence/gi, message: "Correspondence is not plain English. Try to be specific, like postal address, contact address or email address.", title:"Correspondence"},
    { regex: /counter(\s|\u002D|\u2013|\u2014|\u2012|\u2015|\u2212|\u00AD|\uFE58|\uFF0D)?sign(ator(y|ies))?/gi, message: "Countersignatory is not plain English. Instead, try the person who can confirm your identity or you must have your application signed by someone else.", title:"Countersignatory"},
    { regex: /(?!criminal\sjustice\ssystem)[cC]riminal\s[jJ]ustice\s[sS]ystem/g, message: "Spell criminal justice system in lower case.", title:"Criminal justice system"},
    { regex: /\bcustomer/gi, message: "Avoid calling the people who use our services customers. Use you or be specific when describing them, for example applicant or asylum seeker.", title: "Customers"},
    { regex: /\bsecondary\scontrol/gi, message: "Use customs rather than secondary control", title:"Secondary control"},
    { regex: /customs\sofficer/gi, message: "Use Border Force officer rather than customs officer", title:"Customs officer"},
    { regex: /\bdependant\s(.*\s)?(up)?on/gi, message: "Use dependant as a noun and dependent as an adjective. For example 'The dependant is dependent on support'.", title:"Dependant/dependent"}, // Won't catch relative pronoun sentences, e.g. "Upon her I am dependant" - although this is not plain English!
    { regex: /(?!DBS\sadult\sfirst)DBS\s[aA]dult\s[fF]irst/g, message: "Use lower case for adult first.", title: "DBS adult first"},
    { regex: /(?!DBS\sadults\sbarred\slist)DBS\s[aA]dults\s[bB]arred\s[Ll]ist/g, message: "Use lower case for adults barred list.", title: "DBS adults barred list"},
    { regex: /([Dd][Bb][Ss])\s[dD]isclosure(?!\sservice)/g, message: "Use DBS certificate rather than DBS disclosure.", title: "DBS disclosure"},
    { regex: /([Dd][Bb][Ss])\s[dD]isclosure\s[sS]ervice/g, message: "Use DBS checking service rather than DBS disclosure service.", title: "DBS checking service"},
    { regex: /(?!DBS\schildren's\sbarred\sservice)([Dd][Bb][Ss])\s[cC]hildren(‘|'|’)s\s[bB]arred\s[sS]ervice/g, message: "Use lower case for children's barred list.", title: "DBS children's barred list"},
    { regex: /Decision\sMaker/g, message: "Spell decision maker in lower case.", title: "Decision maker"},
    { regex: /[Dd]ecision\s[Mm]aking\s[Uu]nit/g, message: "Spell decision making unit in lower case.", title: "Decision making unit"},
    { regex: /digital\sstatus/gi, message: "Avoid using 'digital status' in public-facing services. Instead use 'eVisa' or 'online immigration status'.", title: "Digital status"},
    { regex: /(?!Disclosure\sand\sBarring\sService)[dD]isclosure\sand\s[bB]arring\s[sS]ervice/g, message: "Capitalise Disclosure and Barring Service thusly.", title: "Disclosure and Barring Service"},
    { regex: /\b(e[-]?gates|e[-]?Gates|E[-]?gates|E[-]?Gates?)\b(?!\s*\([^)]*\))/, message: "Explain what eGates means the first time you use it. For example 'You can use an eGate (electronic passport gate)'.", title: "Exlaining eGates on first use"},
    { regex: /(?<!\()\b(e[-]?visa|e[-]?Visa|E[-]?visa|E[-]?Visa?)\b(?!\s*\([^)]*\))/, message: "Explain what eVisa means the first time you use it. For example 'prove your online immigration status (eVisa)'.", title: "Exlaining eVisa on first use"},
    { regex: /(?!eGates)\b[eE][\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D\s]?[gG]ates?\b/g, message: "Spell 'eGates' with a lower case 'e', and without any spaces or hyphens.", title: "eGates"},
    { regex: /(?!eGates)\b[eE][\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D\s]?[gG]visa\b/g, message: "Spell 'eVisa' with a lower case 'e', and without any spaces or hyphens.", title: "eVisa"},
    { regex: /(?!electronic\stravel\sauthorisation)[eE]lectronic\s[tT]ravel\s[aA]uthorisation/g, message: "Use lower case initial letters on electronic travel authorisation. You can use the acronym ETA after the first mention.", title: "electronic travel authorisation"},
    { regex: /enhanced\sdisclosure/gi, message: "Use 'enhanced DBS check' rather than 'enhanced disclosure'.", title: "enhanced disclosure"},
    { regex: /(?!EU\sSettlement\sScheme)EU\s[Ss]ettlement\s[Ss]cheme/g, message: "Capitalise EU Settlement Scheme thusly. You can use the initials EUSS after the first full mention.", title: "EU Settlement Scheme"},  
    { regex: /(?!General\sRegister\sOffice)[Gg]eneral\s[Rr]egist(er|ry|ration)\s[oO]ffice/g, message: "Capitalise General Register Office thusly. It is 'register' not 'registry'. You can use the initials 'GRO' after the first full mention.", title: "General Register Office"},  
    { regex: /(?!GOV\.UK)(?<!(\.|@))[Gg][Oo][Vv]\.[Uu][Kk][^\/]/g, message: "Spell GOV.UK in all upper case.", title: "GOV.UK"},  
    { regex: /[Hh]is\s[mM]ajesty(‘|'|’)s\s[A-Z]/g, message: "Use 'HM' rather than 'His Majesty's' in front of the name of the relevant public body. For example, 'HM Revenue & Customs'.", title: "His Majesty's"},  
    { regex: /\bHMPO\b/g, message: "Do not use 'HMPO' in public-facing services.", title: "HMPO"},  
    { regex: /(?!HM\sPassport\sOffice)HM\s[Pp]assport\s[Oo]ffice/g, message: "Capitalise HM Passport Office thusly.", title: "HM Passport Office"},  
    { regex: /(?!Home\sOffice\sreference\snumber)(HO|Home\sOffice)\s[Rr]eference\s[nN]umber/g, message: "Use lower case for 'reference number' on 'Home Office reference number'.", title: "Home Office reference number"},  
    { regex: /([iI]mmigration\s[aA]dvisor|Immigration\sAdviser)/g, message: "Spell immigration adviser lower case and with an e, not an o.", title: "Immigration adviser"},  
    { regex: /(?!immigration\sbail)[iI]mmigration\s[bB]ail/g, message: "Spell immigration bail in lower case.", title: "Immigration bail"},  
    { regex: /(?!immigration\shealth\ssurcharge)[iI]mmigration\s[hH]ealth\s[sS]urcharge/g, message: "Spell immigration health surcharge in lower case.", title: "Immigration health surcharge"},  
    { regex: /immigration\sofficer/g, message: "Use 'Border Force officer' rather than 'immigration officer'. Only use 'immigration officer' if you have a specific reason.", title: "Immigration officer"},  
    { regex: /(?!Immigration\sRules)[iI]mmigration\s[rR]ules/g, message: "Capitalise 'Immigration Rules'.", title:"Immigration Rules"},  
    { regex: /([iI]ndefinite\sleave\sto\s([eE]nter|[rR]emain)|ILE|ILR)/g, message: "'Use settlement as the plain English term for 'indefinite leave to remain' and 'indefinite leave to enter'. Use both terms together if it helps users understand. For example, 'apply for settlement (indefinite leave to remain).", title: "Indefinite leave to remain/enter"},  
    { regex: /\bsettlement\b/gi, message: "'settlement' is the plain English term for 'indefinite leave to remain' and 'indefinite leave to enter'. Use both terms together if it helps users understand. For example, 'apply for settlement (indefinite leave to remain).", title: "Settlement"},  
    { regex: /(?!King(‘|'|’)s\sSpeech)[Kk]ing(‘|'|’)s\s[sS]peech/g, message: "Capitalise 'King's Speech' thusly.", title: "King's Speech"},  
    { regex: /(?<!indefinite\s)(limited\s)?leave\sto\senter/gi, message: "Use 'permission to enter' as the plain English term for 'leave to enter' or 'limited leave to enter'. Use both terms together if it helps users understand.", title: "Permission to enter"},  
    { regex: /(?<!indefinite\s)(limited\s)?leave\sto\sremain/gi, message: "Use 'permission to stay' as the plain English term for 'leave to remain' or 'limited leave to remain'. Use both terms together if it helps users understand.", title: "Permission to stay"},  
    { regex: /(?!letter\sof\sauthority)[Ll]etter\s[oO]f\s[aA]uthority/g, message: "Spell letter of authority in lower case.", title: "Letter of authority"},  
    { regex: /(?!Life\sin\sthe\sUK\sTest)[lL]ife\s[iI]n\s[tT]he\s([uU]\.?[kK]\.?|[uU]nited\s[kK]ingdom)\s[tT]est/g, message: "Life in the UK Test should be spelled thusly, with capitals on the L and T.", title: "Life in the UK Test"},  
    { regex: /(?<!GOV\.UK\sOne\s)(\blog[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]ins?\b|\blogins?\b)/gi, message: "Use 'sign in' rather than 'log in'.", title: "Sign in"},  
    { regex: /\bsign\sinto\b/gi, message: "Use 'sign in to' rather than 'sign into'.", title: "Sign into"},  
    { regex: /(?!Migrant\sHelp)\b[mM]igrants?\b/gi, message: "Avoid using 'migrants'. Try to be specific, such as 'applicant', 'claimant', 'employee' or 'worker'. If you cannot be specific, use 'people'.", title: "Migrants"},  
    { regex: /can('|’|‘)t|won('|’|‘)t|don('|’|‘)t|isn('|’|‘)t|aren('|’|‘)t|wasn('|’|‘)t|weren('|’|‘)t|doesn('|’|‘)t|didn('|’|‘)t|hasn('|’|‘)t|haven('|’|‘)t|hadn('|’|‘)t/gi, message: "Avoid all contractions. Research shows that contractions make content difficult to understand for people with limited fluency.", title: "Negative contractions"},  
    { regex: /you('|’|‘)re|it('|’|‘)s|we('|’|‘)re|they('|’|‘)re|I('|’|‘)ve|you('|’|‘)ve|we('|’|‘)ve|they('|’|‘)ve|there('|’|‘)s|that('|’|‘)s|who('|’|‘)s|what('|’|‘)s|where('|’|‘)s|when('|’|‘)s|why('|’|‘)s|how('|’|‘)s|let('|’|‘)s/gi, message: "Avoid all contractions. Research shows that contractions make content difficult to understand for people with limited fluency.", title: "Present tense contractions"},  
    { regex: /I('|’|‘)ll|you('|’|‘)ll|we('|’|‘)ll|they('|’|‘)ll|he('|’|‘)ll|she('|’|‘)ll|it('|’|‘)ll|there('|’|‘)ll|that('|’|‘)ll|who('|’|‘)ll|what('|’|‘)ll|where('|’|‘)ll|when('|’|‘)ll|why('|’|‘)ll|how('|’|‘)ll/gi, message: "Avoid all contractions. Research shows that contractions make content difficult to understand for people with limited fluency.", title: "Future tense contractions"},  
    { regex: /I('|’|‘)d|you('|’|‘)d|we('|’|‘)d|they('|’|‘)d|he('|’|‘)d|it('|’|‘)d|there('|’|‘)d|that('|’|‘)d|who('|’|‘)d|what('|’|‘)d|where('|’|‘)d|when('|’|‘)d|why('|’|‘)d|how('|’|‘)d/gi, message: "Avoid all contractions. Research shows that contractions make content difficult to understand for people with limited fluency.", title: "Other contractions"},  
    { regex: /\bnotif(ying|ication|ie(d|s))/gi, message: "Avoid using 'notification' or 'notify'. Try to be specific about contact, such as, 'we will send you an email' or 'how do you want to be contacted?'.", title: "Notification"},  
    { regex: /(?<!GOV\.UK\s)\bnotify/gi, message: "Avoid using 'notification' or 'notify'. Try to be specific about contact, such as, 'we will send you an email' or 'how do you want to be contacted?'.", title: "Notify"},  
    { regex: /(online|digital)\s(?<!immigration\s)status/gi, message: "Avoid using 'online status' or 'digital status' when referring to someone's immigration status. Use 'online immigration status' instead.", title: "Online status"},  
    { regex: /\bpersons|individuals\b/gi, message: "Use 'people' as a plural of person, rather than 'persons' or 'individuals'.", title: "People"},  
    { regex: /\bplease\b/gi, message: "Use 'please' sparingly. See guidance in <a href=https://www.gov.uk/service-manual/design/writing-for-user-interfaces>Writing for user interfaces</a> on GOV.UK.", title: "Please"},  
    { regex: /(?!points[\u002D\u2013\u2014\u2012\u2015\u2212\uFE58\uFF0D]based\ssystem)\b[pP]oints(\s|[\u002D\u2013\u2014\u2012\u2015\u2212\uFE58\uFF0D])[Bb]ased\s[Ss]ystem/g, message: "Spell points-based system in lower case and hyphenate.", title: "points-based system"},  
    { regex: /(?!Police\sNational\sComputer)[Pp]olice\s[Nn]ational\s[Cc]omputer/g, message: "Spell the initial letters of Police National Computer in upper case, for example 'Police National Computer (PNC)'. You can use 'PNC' after the first full mention.", title:"Police National Computer"},  
    { regex: /\bpurdah/gi, message: "Use 'pre-election period', rather than 'purdah'.", title:"Purdah"},  
    { regex: /\b(trooper|gunner|signaller|sapper|guardsman|rifleman|kingsman|lance\scorporal|corporal|sergeant|staff\ssergeant|colour\ssergeant|(warrant\sofficer\sclass\s(two|2)|wo2)|sergeant\smajor|(warrant\sofficer\sclass\s(one|1)|wo1)|regimental\ssergeant\smajor|officer\scadet|second\slieutenant|lieutenant|captain|major|lieutenant\scolonel|commanding\sofficer|colonel|brigadier|major\sgeneral|lieutenant\sgeneral|field\smarshal)(\s[A-Z]\w+){2}/g, message: "Capitalise the rank before the name, as in 'Field Marshal Joan Smith'.", title:"Military rank"},  
    { regex: /\b(constable|sergeant|inspector|chief\sinspector|superintendent|chief\ssuperintendent|commander|assistant\schief\sconstable|deupty\sassistant\scommissioner|deputy\schief\sconstable|assistant\scommissioner|deputy\scommissioner|(?<!high\s)commissioner|chief\sconstable)(\s[A-Z]\w+){2}/g, message: "Capitalise the rank before the name, as in 'Detective Inspector Joan Smith'.", title:"Police rank"},  
    { regex: /\brefugees?\b/gi, message: "Make sure you only use refugee to describe an asylum claimant who has been granted refugee status.", title:"Refugee"},  
    { regex: /(?!senior\scivil\sservice)[sS]enior\s[cC]ivil\s[sS]ervice/g, message: "Lower case the initial letters of 'senior civil service'. You can use the acronym SCS after the first full mention.", title: "Senior civil service"},  
    { regex: /Sponsor[s‘'’]?s?\b/g, message: "Lower case the word 'sponsor' when referring to a company or person sponsoring a person to work in the UK.", title: "Sponsor"},  
    { regex: /(?!sponsorship\sreference\snumber)[Ss]ponsorship\s[rR]eference\s[Nn]umber/g, message: "Spell 'sponsorship reference number' in lower case.", title: "Sponsorship reference number"},  
    { regex: /sorry/gi, message: "Avoid using 'sorry'. See guidance in <a href=https://www.gov.uk/service-manual/design/writing-for-user-interfaces Writing for user interfaces</a> on GOV.UK.", title: "Sorry"},  
    { regex: /(?!Sovereign\sBase\sAreas)[sS]overeign\s[bB]ase\s[aA]reas/g, message: "Capitalise 'Sovereign Base Areas' thusly", title: "Sovereign Base Areas"},  
    { regex: /\bthank\syou\b/gi, message: "Use 'thank you' sparingly. See guidance in <a href=https://www.gov.uk/service-manual/design/writing-for-user-interfaces>Writing for user interfaces</a> on GOV.UK.", title: "Thank you"},
    { regex: /(?!EEA\sbiometric\sresidence\scard)[Ee][Ee][Aa]\s[Bb]iometric\s[Rr]esidenc[ey]\s[Cc]ard/g, message: "Spell 'EEA biometric residence card' thusly, with upper case 'EEA' and lower case 'biometric residence card'.", title: "EEA biometric residence card"},
    { regex: /(?!UK\sVisa\sand\sCitizenship\sApplication\sServices)[uU]\.?[kK]\.?\s[vV]isa\s(&|and)\s[cC]itizenship\s[aA]pplication\s[sS]ervices/g, message: "Spell 'UK Visa and Citizenship Services' thusly, without a & and with first-letter capitals.", title: "UK Visa and Citizenship Services"},
    { regex: /(?!UK\sVisas\sand\sImmigration)[uU]\.?[kK]\.?\s[vV]isas\s(&|and)\s[iI]mmigration/g, message: "Spell 'UK Visas and Immigration' thusly, without a & and with first-letter capitals.", title: "UK Visas and Immigration"},
    { regex: /(?!unique\sapplication\snumber)[uU]nique\s[aA]pplication\s[nN]umber/g, message: "Spell 'unique application number' thusly, with lower case first letters.", title: "Unique application number"},
    { regex: /(be(ing)?|is|are|were|was|am|makes?|made|making)\s.*user-centred.*/gi, message: "Do not hyphenate user centred when using as a noun, as in 'teams need to be user centred'.", title: "User centred"},
    { regex: /\buser\scentred\s\w*/gi, message: "Hyphenate user-centred when using as an adjective, as in 'user-centred design'.", title: "User-centred"},
    { regex: /([G]lobal\s[tT]alent\s|[hH]igh\s[pP]otential\s|[gG]raduate\s|[fF]amily\s|Ukraine\s|[mM]obility\s|[vV]isitor\s|[bB]usiness\s|[bB]ritish\s[nN]ational\s?(\(*[oO]verseas\)*\s*)*|([sS]killed\s|[tT]emporary\s|[sS]econdment\s)\s[wW]orker\s|[rR]ight\s[oO]f\s[aA]bode\s|[tT]ier\s[1-5]\s|[tT]ransit\s|[mM]arriage\s|[sS]tudent\s|[sS]tudy\s|[sS]cheme\s|[rR]epresentative\s|[sS]cale[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D][uU]p\s|[fF]ounder\s|[sS]pouse\s|[pP]artner\s|[aA]ncestry\s|[rR]eunion\s|[rR]efugee\s|[aA]sylum\s|[dD]ependant\s|[sS]ettlement\s|ILR\s|[rR]emain\s|EUSS\s|[mM]ember\s|[sS]tart[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D][uU]p\s|[rR]esident\s).*[rR]outes?.*/g, message: "Use 'visa' rather than terms like 'route'. For example, use 'graduate visa' rather than 'graduate route'.", title: "visa"},
    { regex: /(?!Visa\sApplication\sCentre)[vV]isa\s[aA]pplication\s[cC]ent(re|er)/g, message: "Spell 'Visa Application Centre' using UK English spelling and uppercase first letters.", title: "Visa Application Centre"},
    { regex: /((visa)*\sprocessing\spost|visa\ssection|(visa)*\sissuing\soffice)/gi, message: "In the context of visas, do not use 'processing post', 'section' or 'issuing office'. Use 'Visa Application Centre' instead.", title: "Processing post/section/issuing office"},
    { regex: /.*\b(watch[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]list|Watchlist)/g, message: "Spell 'watchlist' in lower case and as one word.", title: "Watchlist"},
    { regex: /\bphotographs?(?!y|e[rd]|ing)\b/gi, message: "Use 'photo' if you mean a photo taken with a camera. Do not use 'photograph', 'image' or 'picture'.", title: "Photo"},
    { regex: /\bsiblings?(hip|[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]in[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]law)?/gi, message: "Sibling is not plain English and may be hard to translate. Use 'brother or sister' instead.", title: "Sibling"},
    { regex: /\bspous(es?|al)([\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D].+?)?/gi, message: "User research found that spouse is not plain English. Consider using husband or wife instead. For example, 'Do you want to add a husband or wife to your referral?'", title: "Spouse"},
    { regex: /\bmaiden\snames?/gi, message: "The term maiden name implies that only women change their family name after marriage. Consider using more inclusive terms like 'previous last name'.", title: "Maiden name"},
    { regex: /[A-Z][a-z]+\sVisas?\b/gi, message: "Always capitalise the full name of the visa but keep the word 'visa' lower case.", title: "Visa (capitalisation)"},
    { regex: /(?<!GOV\.UK\s|[Ss]ession\s|[Uu]ser\s|[pP]ayment\s|[Uu]nique\s|[Cc]ase\s|[Cc]ustomer\s|[vV]ot(ers?|ing)?\s|[nN]ational\s)(?<![Pp]hoto\s|[dD]igital\s|[oO]ne\s|acceptable\s|valid\s|[Gg]overnment(-?issued)?\s|forms?\sof\s|(carry|bring|provide|show|present|submit|supply|upload)(\s\w+)?\s)\bIDs?\b(?!\s[cC]hecks?(ing)?|\sdocuments?|\s[Ss]cheme|\s[Cc]ards?|\s[bB]adge|\srequirements?|\smatch|\s[vV]erification)/g, message: "Use 'identity' rather than 'ID' because it is plain English and easier to translate. For example, 'prove your identity'. There may be some execptions to this rule.", title: "Identity"},
    { regex: /\b[uU](nited\s)?[kK](ingdom)?\s[pP]assports?/g, message: "Avoid using 'UK passport'. The official term for a passport issued by HMPO is a 'British passport'.", title: "UK passport"},
    { regex: /\b(?:remote\s+video((\s|\u002D|\u2013|\u2014|\u2012|\u2015|\u2212|\u00AD|\uFE58|\uFF0D)?conferencing)?\scalls?|(remote\s)?(?!video\scalls?)(remote|virtual|online|video)\s((call|meeting|(tele)?conference)s?))/gi, message: "Use 'video call' for meetings or appointments that allow participants to see and hear each other using devices with cameras and screens. For example, 'your appointment will be a video call'. Avoid less specific terms like 'remote', 'virtual meeting', 'online meeting' or 'video conference'.", title: "video call"},
    { regex: /\btelephon(e|ed|es|ing|y)\b/gi, message: "Use 'phone' instead of 'telephone'.", title: "telephone"},
    { regex: /(?<!(smart\s?|mobile\s))phones?\b/gi, message: "If it is important, specify the type of phone. For example, 'you will need a smartphone to download the app'.", title: "telephone"},
    { regex: /(?<!(product|font|language)\s?)((immediate|close|extended|non-)\s?)?\bfamil(y|ies)\b(?!-friendly)(\smembers?)?(?!(\s((ticket|context|day|restaurant|pub|area|environment|atmosphere|setting|home|affair|tradition|business|brand|court|law|proceedings)s?))|-(owned|run))/gi, message: "Do not assume users know what you mean by 'family', and be specific about who is included.", title: "family"},
     
    //Writing about disability rules - won't flag 'attack' 'fit' or 'spell' - these are too generic
    { regex: /(the\s)?handicapped/gi, message:"Use 'disabled' instead of 'handicapped'.", title:"Writing about disability", },
    { regex: /wheelchair[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]bound|confined\sto\sa\swheelchair/gi, message:"Use 'wheelchair user' instead.", title:"Writing about disability", },
    { regex: /(afflicted\sby|suffer(s|ing|ed)?\s(from|with))/gi, message:"Use 'has [name of condition or impairment]' instead of 'afflicted by' or similar.", title:"Writing about disability", },
    { regex: /mentally\s(handicapped|defective|challenged)|retarded|subnormal/gi, message:"Use 'with a learning disability/disabilities' instead.", title:"Writing about disability", },
    { regex: /cripple/gi, message:"Use 'disabled person' instead.", title:"Writing about disability", },
    { regex: /spastic/gi, message:"Use 'person with cerebral palsy' instead.", title:"Writing about disability", },
    { regex: /able[\s\u002D\u2013\u2014\u2012\u2015\u2212\u00AD\uFE58\uFF0D]bodied/gi, message:"Use 'non-disabled' instead.", title:"Writing about disability", },
    { regex: /insane|mental\spatient|mad\b/gi, message:"Use 'person with a mental health condition' instead.", title:"Writing about disability", },
    { regex: /deaf\sand\sdumb|deaf\smute/gi, message:"Use 'deaf, user of British Sign Language (BSL), or person with a hearing impairment' instead.", title:"Writing about disability", },
    { regex: /the\sblind/gi, message:"Use 'people with visual impairments', 'blind people', or 'blind and partially sighted people' instead.", title:"Writing about disability", },
    { regex: /(an?|is|are)?\sepileptics?/gi, message:"Use 'people with epilepsy'instead.", title:"Writing about disability", },
    { regex: /(an?|is|are)?\sdiabetics?/gi, message:"Use 'people with diabetes'instead.", title:"Writing about disability", },
    { regex: /(an?|is|are)?\sdepressives?/gi, message:"Use 'people with depression'instead.", title:"Writing about disability", },
    { regex: /\bdwarf\b|\bmidget\b/gi, message:"Use 'someone with restricted growth or short stature'instead.", title:"Writing about disability", },
    { regex: /the\sdisabled|(people|person)\swith\s(disabilities|a\sdisability)/gi, message: "Use 'disabled people' instead of 'the disabled' or 'people with disabilities'.", title: "disabled people" },
    { regex: /\b(?!POISE\b)[Pp][Oo][Ii][Ss][Ee]\b/g, message: "Use POISE, not Poise. You do not need to write the acronym out in full.", title: "POISE" },
  ];

// Collect matches for each pattern
const matchesBypattern = regexPatterns.map(pattern => {
    const matches = [];
 
    sentences.forEach(sentence => {
 
        const flags = pattern.regex.flags.includes('g')
            ? pattern.regex.flags
            : pattern.regex.flags + 'g';
 
        const regex = new RegExp(pattern.regex.source, flags);
 
        for (const match of sentence.matchAll(regex)) {
 
            const foundText = match[0];
            const position = match.index;
 
            matches.push({
                beforeMatch: sentence.slice(0, position),
                matchedText: foundText,
                afterMatch: sentence.slice(position + foundText.length)
            });
        }
    });
 
    return { pattern, matches };
});
 



  const ukEnglishregexPatterns = [
    //A
    { regex: /accessoriz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /Acclimatiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /Activiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /adaptor/gi, message: "Use 'adapter' in UK English", title: "US spelling detected", },    
    { regex: /Advertiz(?!em)/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /Aerosoliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /\baging\b/gi, message: "Use 'ageing' in UK English", title: "US spelling detected", },    
    { regex: /Agonis(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /\bairplane\b|\bairplanes\b/gi, message: "Use 'aeroplane' in UK English", title: "US spelling detected", },    
    { regex: /Alchemiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /Alkaliniz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /Alkaliz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /Allegoriz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /Alkaliz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /Alphabetiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /aluminum/gi, message: "Use 'aluminium' in UK English", title: "US spelling detected", },    
    { regex: /amortiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /Analogiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /analyz(?!(iz|t|es))/gi, message: "Prefer -lys spellings and use UK English", title: "US spelling detected", },    
    { regex: /Anatomiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /anemi/gi, message: "Use 'anaemia' in UK English", title: "US spelling detected", },    
    { regex: /anesthe/gi, message: "Use 'anaesthesia/anaesthetic' in UK English", title: "US spelling detected", },    
    { regex: /anatomiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /anesthetiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /angliciz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /animaliz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /anodiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /antagoniz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /anodiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /antenna/gi, message: "Usually localised to 'aerial' in UK English", title: "US spelling detected", },    
    { regex: /anthologiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /anyplace/gi, message: "Use 'anywhere' in UK English", title: "US spelling detected", },    
    { regex: /aphoriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /apologiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /apostatiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /apostatiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /\bappalls?\b/gi, message: "Use 'appal(s)' in UK English", title: "US spelling detected", },    
    { regex: /appetiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /appriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /arabiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /arboriz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /archaiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },    
    { regex: /archeolog/gi, message: "Use 'archaeology' in UK English", title: "US spelling detected", },    
    { regex: /\barmor(?!eal)/gi, message: "Use 'armour' in UK English", title: "US spelling detected", },    
    { regex: /aromatiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /artifact/gi, message: "Use 'artefact' in UK English", title: "US spelling detected", },
    { regex: /arugula/gi, message: "Use 'rocket' for UK English", title: "US spelling detected", },
    { regex: /asphalt/gi, message: "Use 'tarmac' instead of asphalt in UK English", title: "US spelling detected", },
    { regex: /atomiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /atticiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /(?<!power\sof\s)attorney/gi, message: "Check the context: 'attorney' can normally be localised in UK English", title: "US spelling detected", },
    { regex: /authoriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /automatiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /autotomis/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /avianiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /\bax\b/gi, message: "Use 'axe' for UK English", title: "US spelling detected", },
    { regex: /axiomatiz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /azotiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },

    //B
    { regex: /bacteriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /\bbalk\b|\bbalked\b|\bbalks\b|\bbalking\b/gi, message: "'Balk' becomes 'baulk' in UK English", title: "US spelling detected", },
    { regex: /banaliz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /\bband(-|\s)?aid/gi, message: "Use 'plaster' in UK English", title: "US spelling detected", },
    { regex: /\bbanisters?/gi, message: "Use 'bannister' in UK English", title: "US spelling detected", },
    { regex: /baptiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /bastardiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /behavior/gi, message: "Use 'behaviour' in UK English", title: "US spelling detected", },
    { regex: /behoove/gi, message: "Use 'behove' in UK English", title: "US spelling detected", },
    { regex: /beltway/gi, message: "'Beltway' > 'ringroad' in UK English", title: "US spelling detected", },
    { regex: /beveled/gi, message: "Use 'bevelled' in UK English", title: "US spelling detected", },
    { regex: /bipolariz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /birthdate/gi, message: "Use 'date of birth' in UK English", title: "US spelling detected", },
    { regex: /\bblond\b/gi, message: "Use 'blonde' in UK English", title: "US spelling detected", },
    { regex: /botaniz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /breathalyz/gi, message: "Use 'breathalyse' in UK English", title: "US spelling detected", },
    { regex: /bromiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /brutaliz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /burglariz/gi, message: "Use 'burgle' in UK English", title: "US spelling detected", },
    { regex: /burned/gi, message: "Prefer 'burnt' in UK English", title: "US spelling detected", },

    //C
    { regex: /calisthenics/gi, message: "Use 'callisthenics' in UK English", title: "US spelling detected", },
    { regex: /caloriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /canaliz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /cancelatio/gi, message: "Use 'cancellation' in UK English", title: "US spelling detected", },
    { regex: /canceled/gi, message: "Use 'cancelled' in UK English", title: "US spelling detected", },
    { regex: /canceling/gi, message: "Use 'cancelling' in UK English", title: "US spelling detected", },
    { regex: /candor/gi, message: "Use 'candour' in UK English", title: "US spelling detected", },
    { regex: /cannibaliz(?!(m|t))/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /canoniz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /capitaliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /caponiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /capsuliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /carameliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /carboliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /carboniz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /carburetor/gi, message: "Use 'carburettor' in UK English", title: "US spelling detected", },
    { regex: /carburiz/gi, message: "Use 'carburettor' in UK English", title: "US spelling detected", },
    { regex: /cataboliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /catalyz/gi, message: "Use 'catalyse' in UK English", title: "US spelling detected", },
    { regex: /categoriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /catheteriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /catholiciz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /cauteriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /\bcenter\b|\bcenters\b/gi, message: "Use 'centre' in UK English", title: "US spelling detected", },
    { regex: /centered/gi, message: "Use 'centred' in UK English", title: "US spelling detected", },
    { regex: /centering/gi, message: "Use 'centring' in UK English", title: "US spelling detected", },
    { regex: /centerfol/gi, message: "Use 'centrefold' in UK English", title: "US spelling detected", },
    { regex: /centerpiec/gi, message: "Use 'centrepiece' in UK English", title: "US spelling detected", },
    { regex: /centraliz/gi, message: "Use 'centralise' in UK English", title: "US spelling detected", },
    { regex: /cesarea/gi, message: "Use 'caesarean' in UK English", title: "US spelling detected", },
    { regex: /channeled/gi, message: "Use 'channelled' in UK English", title: "US spelling detected", },
    { regex: /channeling/gi, message: "Use 'channelling' in UK English", title: "US spelling detected", },
    { regex: /channeliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /checkbook/gi, message: "Use 'cheque book' in UK English", title: "US spelling detected", },
    //Checkboxes regex would normally go here, but omitted due to design system wording
    { regex: /checkered/gi, message: "Use 'chequered' in UK English", title: "US spelling detected", },
    { regex: /chili/gi, message: "Use 'chilli' in UK English", title: "US spelling detected", },
    { regex: /chiseled/gi, message: "Use 'chiselled' in UK English", title: "US spelling detected", },
    { regex: /chromiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /cinematiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /\bcipher/gi, message: "Use 'cypher' in UK English", title: "US spelling detected", },
    { regex: /circulariz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /civilianiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /civiliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /clamor/gi, message: "Use 'clamour' in UK English", title: "US spelling detected", },
    { regex: /classiciz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /classiciz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /climatiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /(?<!(come\sout\sof\sthe\s|skeletons?\sin\s\w+\s))closet/gi, message: "Use 'wardrobe' in UK English", title: "US spelling detected", },
    { regex: /cogniz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /colonializ/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /coloniz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /color/gi, message: "Use 'colour' in UK English", title: "US spelling detected", },
    { regex: /coloriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /communaliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /communiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /compartmentaliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /compriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /computeriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /concertiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /concretiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /conveyoriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /conveyoriz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /cosmeticiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /councilor/gi, message: "Use councillor in UK English", title: "US spelling detected", },
    { regex: /counsel(ed|ing|or)/gi, message: "Use 'counselling/counsellor/counselled' in UK English", title: "US spelling detected", },
    { regex: /coverall/gi, message: "Use 'overall' in UK English", title: "US spelling detected", },
    { regex: /cozy/gi, message: "Use 'cosy' in UK English", title: "US spelling detected", },
    { regex: /crenelated/gi, message: "Use 'crenellated' in UK English", title: "US spelling detected", },
    { regex: /crenelated/gi, message: "Use 'crenellated' in UK English", title: "US spelling detected", },
    { regex: /creolize/gi, message: "Use 'creolise' in UK English", title: "US spelling detected", },
    { regex: /\bcribs?\b/gi, message: "Use 'cot' in UK English", title: "US spelling detected", },
    { regex: /criminaliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /criticiz/gi, message: "Use 'cot' in UK English", title: "US spelling detected", },
    { regex: /cruele(st|r)/gi, message: "Use 'crueller/cruellest' in UK English", title: "US spelling detected", },
    { regex: /crystaliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /customiz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /cutiniz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
    { regex: /cycliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },

    //C
    { regex: /decimaliz/gi, message: "Prefer -ise spellings and use UK English", title: "US spelling detected", },
  ];

  // === ACRONYM EXPLANATION CHECK ===

  const explainedAcronyms = new Set();
  const excludedAcronyms = new Set ([
    'UK',
    'UN',
    'USA',
    'DVLA',
    'EU',
    'VAT',
    'BBC',
    'VPN',
    'ID',
    'URL',
    'GOV',
    'CCTV',
    'NHS',
    'IT',
    'PDF',
    'DNA',
    'PO',
    'OK',
    'MOT',
    'GPS',
    'OANDA',
    'GOV.UK',
    'JPG',
    'PNG',
    'WAV',
    'MOV',
    'BA',
    'GCSE',
    'PHD',
    'BTEC',
    'NVQ',
    'OBE',
    'ACMA',
    'MRCGP',
    'ACII',
    'MP',
    'LLB',
    'MBE',
    'DIY',
    'GP',
    'HTML',
    'ID',
    'MI5',
    'MI6',
    'MOT',
    'MP',
    'PAYE',
    'SORN',
    'TV',
    'KCB',
    'KBE',
    'CBE',
    'COVID'
  ]);
  
  // match acronym-like patterns
  // Roman numeral exclusion
  function isRomanNumeral(str) {
    return /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX)$/.test(str);
  }

  const explanationPatterns = [
      /\b([A-Z]{2,})\s*\([^)]+\)/g, // ACRONYM (Explanation)
      /\([^)]+\)\s*([A-Z]{2,})\b/g, // (Explanation) ACRONYM
      /\(([A-Z]{2,})\)/g            // (ACRONYM)
    ];
    
  explanationPatterns.forEach(pattern => {
    let match;
    while ((match = pattern.exec(concatenatedText)) !== null) {
      explainedAcronyms.add(match[1]);
    }
  });

  
  //track first occurrences
const acronymPattern = /\b(?=[A-Z]{2,})\b(?![A-Z]{2,}([^.@\s]*[.@]))[A-Z]{2,}(?<!\.(COM|ORG|EU|AC|EDU|GOV|UK))\b/g;
const unexplained = [];

sentences.forEach(sentence => {
  acronymPattern.lastIndex = 0;
  let match;
  while ((match = acronymPattern.exec(sentence)) !== null) {
    const acronym = match[0];
    if (
      !explainedAcronyms.has(acronym) &&
      !excludedAcronyms.has(acronym) &&
      !isRomanNumeral(acronym)
    ) {
      unexplained.push({
        acronym,
        sentence,
        beforeMatch: sentence.slice(0, match.index),
        afterMatch: sentence.slice(match.index + acronym.length)
       });
    }
  }
});


if (unexplained.length > 0 ) {
  styleIssueCount++;
  unexplainedAcronyms.push({
    source: 'general',
    ruleId: 'unexplained-acronyms',
    title: 'Unexplained acronyms',
    guidance: 'You have used acronyms without explaining them the first time you use them.',
    matches: unexplained,
    matchCount: unexplained.length
  });
}

  matchesBypattern.forEach(({ pattern, matches }) => {
    if (matches.length > 0) {
      styleIssueCount++;
      hoStyleIssues.push({
        source: 'ho-style',
        title: pattern.title,
        guidance: pattern.message,
        matches: matches,
        matchCount: matches.length
      })
    }
  });

// GOVUK and terminology consistency check
  const terminologyFindings = checkTerminology(userText);

  const groupedFindings = Object.groupBy(
    terminologyFindings,
    finding => finding.ruleId || finding.title
  );

  for (const [ruleId, matches] of Object.entries(groupedFindings)) {
    const firstFinding = matches[0];
    styleIssueCount++;
    const issue = {
      source: firstFinding.source,
      ruleId: firstFinding.ruleId || ruleId,
      title: firstFinding.title,
      guidance: firstFinding.guidance || firstFinding.message,
      matches: matches
      .filter(finding => finding.matchedText)
      .map(finding => ({
        beforeMatch: finding.beforeMatch,
        matchedText: finding.matchedText,
        afterMatch: finding.afterMatch
      })),
      matchCount: matches.filter(finding => finding.matchedText).length
    };
    if (issue.source === 'govuk') {
      govukStyleIssues.push(issue);
    }
    else if (issue.source === 'ho-style') {
      hoStyleIssues.push(issue);
    }
    }


//Readability patterns
const wordSegmenter = new Intl.Segmenter("en-GB", { granularity: "word" });
const sentenceSegmenter = new Intl.Segmenter("en-GB", { granularity: "sentence" });
const charSegmenter = /[\p{L}\p{N}]/u;
const readingAge = {
    1: "5-6",
    2: "6-7",
    3: "7-8",
    4: "8-9",
    5: "9-10",
    6: "10-11",
    7: "11-12",
    8: "12-13",
    9: "13-14",
    10: "14-15",
    11: "15-16",
    12: "16-17",
    13: "17-18",
    14: "18-22" 
  };
function getReadabilityMetrics(text) {
  const totalWordCount = [...wordSegmenter.segment(text)].filter(segment => segment.isWordLike).length;
  const totalSentenceCount = [...sentenceSegmenter.segment(text)].filter(segment => segment.segment.trim()).length;
  const totalCharacterCount = [...text].filter(char => charSegmenter.test(char)).length;
  const avgWordsPerSentence = Math.round(totalWordCount/totalSentenceCount);
  const avgCharsPerWord = Math.round(totalCharacterCount/totalWordCount);
  const rawAutomatedReadabilityIndex = 4.71 * (totalCharacterCount / totalWordCount) + 0.5 * (totalWordCount / totalSentenceCount) - 21.43;
  const automatedReadabilityIndex = Math.ceil(rawAutomatedReadabilityIndex);
  return {
    totalWordCount,
    totalSentenceCount,
    totalCharacterCount,
    avgWordsPerSentence,
    avgCharsPerWord,
    rawAutomatedReadabilityIndex,
    automatedReadabilityIndex,
    ageRange: readingAge[automatedReadabilityIndex] ?? "22+"
  };
}
function calculateOverLongSentences(text) {
  const sentences = [...sentenceSegmenter.segment(text)].filter(segment => segment.segment.trim());
  const over15Words = [];
  const over25Words = [];
  const over35Words = [];
  if (sentences.length === 0) {
  return 'no-sentences';
  };

  for (const sentence of sentences) {
      const wordCount = [...wordSegmenter.segment(sentence.segment.trim()) ].filter(segment => segment.isWordLike).length;
      if (wordCount >35) {
        over35Words.push({
          sentence: sentence.segment.trim(),
          wordCount
      })
      }
      else if (wordCount >25) {
        over25Words.push({
          sentence: sentence.segment.trim(),
          wordCount
      })
      }
      else if (wordCount >14) {
        over15Words.push({
          sentence: sentence.segment.trim(),
          wordCount
      })
      }

  };
  const totalLongSentences = over15Words.length + over25Words.length + over35Words.length;
  return {
        over15Words,
        over25Words,
        over35Words,
        totalLongSentences
      }
}
function calculateOverLongParagraphs(text) {
  const over5sentenceParagraphs = [];
  const paragraphs = text
    .split(/\r?\n\s*\r?\n/)
    .filter( paragraph => paragraph.trim());
  if (paragraphs.length === 0) {
    return {
      over5sentenceParagraphs: []
    };
  }
  for (const paragraph of paragraphs) {
    const punctuationCount = (paragraph.match(/[.!?]/g) || []).length;
    if (punctuationCount === 0) {
      continue;
    }
    const sentenceCount = [...sentenceSegmenter.segment(paragraph)].filter(segment => segment.segment.trim()).length;
    if (sentenceCount > 5) {
      over5sentenceParagraphs.push({
        paragraph: paragraph.trim(),
        sentenceCount
    })
  }
}
return {
  over5sentenceParagraphs
  };
}
const overLongSentences = calculateOverLongSentences(userText);

const overLongParagraphs = calculateOverLongParagraphs(userText);

const readabilityMetrics = getReadabilityMetrics(userText);

const hasStyleIssues = unexplainedAcronyms.length > 0 || hoStyleIssues.length > 0 || govukStyleIssues.length > 0;


return { 
  styleIssueCount,
  hasStyleIssues,
  unexplainedAcronyms,
  hoStyleIssues,
  govukStyleIssues,
  readabilityMetrics,
  overLongSentences,
  overLongParagraphs
  };


};


module.exports = checkTextRules;

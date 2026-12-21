const govukRules = require('../../external/importers/govuk-rules')


function getSentenceContainingMatch(text, position) {
    let start = position;
    let end = position;

    while (start > 0 &&
        !['.', '!', '?', '\n'].includes(text[start-1])
    ) {
        start--;
    }
    while (end < text.length &&
        !['.', '!', '?', '\n'].includes(text[end])
    ){
        end++;
    }
    if (end < text.length) {
        end++;
    }
    return {
        sentence: text.slice(start, end),
        sentenceStart: start,
        sentenceEnd: end
    };
}

function highlightMatch(sentence, matchText, relativePosition) {
    return (sentence.slice(0, relativePosition) + `<strong>${matchText}</strong>` + sentence.slice(relativePosition + matchText.length));
}

//evaluate pattern engine
function evaluatePattern(rule, text) {
    const findings = [];
    const patterns = rule.check?.patterns || [];
    for (const pattern of patterns) {
        const flags = rule.check?.case_sensitive ? 'g' : 'gi';
        const regex = new RegExp(pattern, flags);
        const matches = [...text.matchAll(regex)];
        for (const match of matches) {
            const foundText = match[0];
            const position = match.index;
            const containingSentence = getSentenceContainingMatch(text, position);
            const relativePosition = position - containingSentence.sentenceStart;
            const highlightedSentence = highlightMatch(containingSentence.sentence, foundText, relativePosition);
            findings.push({
                source: 'govuk',
                ruleId: rule.id,
                title: rule.title,
                guidance: rule.guidance,
                sentence: highlightedSentence
            });
        }
    }
    return findings
}

//evaluate correct forms engine
function evaluateCorrectForms(rule, text) {
    const findings = [];
    const correctForms = rule.check?.correct_forms || [];
    for (const form of correctForms) {
        const regex = new RegExp(
            form.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'
        );
        const matches = [...text.matchAll(regex)]
        for (const match of matches) {
            const foundText = match[0];
            if (foundText!== form) {
                const position = match.index;
                const containingSentence = getSentenceContainingMatch(text, position);
                const relativePosition = position - containingSentence.sentenceStart;
                const highlightedSentence = highlightMatch(containingSentence.sentence, foundText, relativePosition);
                findings.push ({
                    source: 'govuk',
                    ruleId: rule.id,
                    title: rule.title,
                    guidance: rule.guidance,
                    sentence: highlightedSentence
                });
            }
        }
    }
    return findings;
}

function checkTerminology(concatenatedText) {
    const findings = [];
    //GOVUK Assist rules
    const patternRules = govukRules.filter(
        rule =>
            rule.check?.llm === 'none' &&
            rule.check?.patterns?.length > 0 
    );
    console.log('Total imported rules:', govukRules.length)
    console.log('Filtered rules:', patternRules.length)
    for (const rule of patternRules) {
        const patternFindings = evaluatePattern(rule, concatenatedText);
        findings.push(...patternFindings);

    }
    const correctFormRules = govukRules.filter(
        rule =>
            rule.check?.llm === 'none' &&
            rule.check?.correct_forms?.length > 0 
    );
    console.log('Filtered correct form rules:', correctFormRules.length);
    for (const rule of correctFormRules) {
        const correctFormFindings = evaluateCorrectForms(rule, concatenatedText);
        findings.push(...correctFormFindings);
    }

  //Print findings
    console.log(findings)


    //HO style rules
    const term1 = /asylum\sclaimant/gi;
    const term2 = /asylum\sseeker/gi;

    const hasTerm1 = term1.test(concatenatedText);
    const hasTerm2 = term2.test(concatenatedText);

    if (hasTerm1 && hasTerm2) {
        findings.push( {
            title: "Asylum claimant and asylum seeker",
            message: "Do not use both 'asylum claimant' and 'asylum seeker' in the same service. Use one consistently throughout."
        });
    };


    return findings;

};

module.exports = checkTerminology;
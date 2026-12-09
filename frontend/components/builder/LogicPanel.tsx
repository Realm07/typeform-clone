"use client";

import { Icon } from "@/components/shared/Icon";
import { questionValues, supportsLogic } from "@/lib/question-types";
import type { JumpInput, Question } from "@/lib/types";

interface LogicPanelProps {
  question: Question | null;
  questions: Question[];
  onPatch: (questionId: number, jumps: JumpInput[]) => void;
}

export function LogicPanel({
  question,
  questions,
  onPatch,
}: LogicPanelProps) {
  const canUseLogic = question ? supportsLogic(question) : false;
  const values = question ? questionValues(question) : [];
  const targets = questions.filter((item) => item.id !== question?.id);
  const ruleCount = question
    ? question.jumps.filter((jump) => values.includes(jump.value)).length
    : 0;

  function changeRule(value: string, selection: string) {
    if (!question) return;

    const nextJumps: JumpInput[] = [];
    for (const choice of values) {
      const currentJump = question.jumps.find(
        (jump) => jump.value === choice,
      );
      let nextSelection = currentJump
        ? currentJump.target_question_id === null
          ? "end"
          : String(currentJump.target_question_id)
        : "next";

      if (choice === value) {
        nextSelection = selection;
      }

      if (nextSelection === "next") {
        continue;
      }

      nextJumps.push({
        value: choice,
        target_question_id:
          nextSelection === "end" ? null : Number(nextSelection),
      });
    }

    onPatch(question.id, nextJumps);
  }

  return (
    <section className="builder-panel">
      <div className="builder-panel-head">
        <div className="builder-panel-title">
          <Icon name="share" size={16} />
          <h2>Logic</h2>
        </div>
        {canUseLogic ? (
          <span className="builder-panel-hint">
            {ruleCount} {ruleCount === 1 ? "rule" : "rules"}
          </span>
        ) : null}
      </div>

      <div className="builder-panel-body">
        {!question ? (
          <p className="builder-panel-empty">
            Select a question to add branching logic.
          </p>
        ) : null}

        {question && !canUseLogic ? (
          <div className="builder-panel-empty">
            <Icon name="share" size={20} />
            <p>
              Logic jumps work with multiple choice, dropdown, and Yes/No
              questions.
            </p>
            <span>
              Change this question&apos;s type to add branching, or pick a
              choice question from the outline.
            </span>
          </div>
        ) : null}

        {question && canUseLogic ? (
          <>
            <p className="builder-panel-description">
              Send respondents to a different question — or straight to the
              thank you screen — based on their answer.
            </p>

            <div className="logic-rule-list">
              {values.map((value) => {
                const jump = question.jumps.find(
                  (rule) => rule.value === value,
                );
                const selection = jump
                  ? jump.target_question_id === null
                    ? "end"
                    : String(jump.target_question_id)
                  : "next";

                return (
                  <div key={value} className="logic-rule">
                    <span className="logic-rule-value" title={value}>
                      If “{value}”
                    </span>
                    <label className="logic-rule-target">
                      <span className="sr-only">Jump to</span>
                      <select
                        value={selection}
                        onChange={(event) =>
                          changeRule(value, event.target.value)
                        }
                      >
                        <option value="next">Continue to next</option>
                        <option value="end">Go to thank you</option>
                        {targets.map((target) => (
                          <option key={target.id} value={target.id}>
                            Jump to: {target.title || "Untitled question"}
                          </option>
                        ))}
                      </select>
                      <Icon name="chevron-down" size={13} />
                    </label>
                  </div>
                );
              })}
            </div>

            <p className="builder-panel-footnote">
              Jumping to an earlier question can create loops. Prefer
              jumping forward.
            </p>
          </>
        ) : null}
      </div>
    </section>
  );
}

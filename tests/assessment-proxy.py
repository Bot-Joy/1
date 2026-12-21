import importlib.util
import json
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('rules',ROOT/'scripts/assessment_rules.py')
rules=importlib.util.module_from_spec(spec);spec.loader.exec_module(rules)


class AssessmentChecks(unittest.TestCase):
    def payload(self):
        return dict(version=rules.schema()['version'],chapterId=5,process={'gate':{'passed':True},'prediction':{'text':'独立原答'}})

    def response(self):
        chapter=rules.schema()['chapters'][4]
        return {'items':{i['id']:{'score':None,'evidence':'原答证据不足待核。'} for i in chapter['items'] if i['block']=='process'}}

    def test_missing_gate_is_pending(self):
        self.assertIsNone(rules.gate_points(5,{'gate':{'passed':True,'lastScore':5}}))
        result=rules.validate(json.dumps(self.response()),self.payload())
        self.assertIsNone(result['c5-07']['score'])

    def test_gate_answers_are_rescored(self):
        text=(ROOT/'platform-v2/gate-quiz-bank.js').read_text(encoding='utf-8')
        bank=json.loads(text.split('const BANK = ',1)[1].split(';\n',1)[0])
        qs=bank['chapters'][4]['questions']
        gate={'attempts':1,'questionVersion':bank['schemaVersion'],'lastSubmittedAnswers':{str(i):q['answer'] for i,q in enumerate(qs)}}
        self.assertEqual(rules.gate_points(5,{'gate':gate}),10)
        gate['lastSubmittedAnswers']['0']='Z';self.assertIsNone(rules.gate_points(5,{'gate':gate}))

    def test_rejects_invalid_model_output(self):
        for mutation in ('negative','overflow','nan','missing','no-evidence'):
            obj=self.response()
            if mutation=='missing':del obj['items']['c5-06']
            elif mutation=='no-evidence':obj['items']['c5-06']['evidence']=''
            else:obj['items']['c5-06']['score']={'negative':-1,'overflow':15,'nan':float('nan')}[mutation]
            with self.assertRaises(ValueError):rules.validate(json.dumps(obj),self.payload())

    def test_prompt_keeps_missing_evidence_rule(self):
        messages=rules.messages(self.payload())
        self.assertIn('score=null',messages[0]['content'])
        self.assertIn('学生文本',messages[0]['content'])
        p=self.payload();p['version']='old'
        with self.assertRaises(ValueError):rules.messages(p)

    def test_chapter4_standard_reading_is_two_points_only_after_completion(self):
        self.assertEqual(rules.standard_reading_points(4, {'readStandard': {'completed': True, 'accumulatedMs': 5 * 60 * 1000}}), 2)
        self.assertEqual(rules.standard_reading_points(4, {'readStandard': {'completed': False, 'accumulatedMs': 5 * 60 * 1000}}), 0)
        self.assertEqual(rules.standard_reading_points(4, {'readStandard': {'completed': True, 'accumulatedMs': 4 * 60 * 1000 + 59 * 1000}}), 0)

    def test_chapter4_reading_item_is_overridden_deterministically(self):
        payload = dict(version=rules.schema()['version'], chapterId=4,
                       process={'readStandard': {'completed': False, 'accumulatedMs': 0},
                                'qualification': {'version': 'qualification-20261216-1', 'attempts': []}})
        response = {'items': {i['id']: {'score': 2, 'evidence': '模型随意填写，服务器应覆盖。'}
                              for i in rules.schema()['chapters'][3]['items'] if i['block'] == 'process'}}
        result = rules.validate(json.dumps(response, ensure_ascii=False), payload)
        self.assertEqual(result['c4-07']['score'], 0)


if __name__=='__main__':unittest.main()

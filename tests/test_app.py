import unittest
from copy import deepcopy

from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from src import app as app_module


class RegistrationReceiptTests(unittest.TestCase):
    def setUp(self):
        self.original_participants = {
            name: deepcopy(activity["participants"])
            for name, activity in app_module.activities.items()
        }
        app_module.registration_receipts.clear()

    def tearDown(self):
        for name, participants in self.original_participants.items():
            app_module.activities[name]["participants"] = participants
        app_module.registration_receipts.clear()

    def credentials(self, receipt):
        return HTTPAuthorizationCredentials(scheme="Bearer", credentials=receipt)

    def test_signup_returns_receipt_without_exposing_roster(self):
        result = app_module.signup_for_activity(
            "Chess Club", "new-student@mergington.edu"
        )

        self.assertTrue(result["receipt"])
        self.assertNotIn(result["receipt"], str(app_module.get_activities()))
        self.assertNotIn(
            "participants",
            app_module.get_activities()["Chess Club"],
        )
        self.assertEqual(
            app_module.get_activities()["Chess Club"]["participant_count"],
            len(app_module.activities["Chess Club"]["participants"]),
        )

    def test_cancellation_requires_valid_receipt(self):
        participants_before = list(app_module.activities["Chess Club"]["participants"])

        for credentials in (None, self.credentials("invalid")):
            with self.subTest(credentials=credentials):
                with self.assertRaises(HTTPException) as error:
                    app_module.unregister_from_activity("Chess Club", credentials)
                self.assertEqual(error.exception.status_code, 401)

        self.assertEqual(
            app_module.activities["Chess Club"]["participants"],
            participants_before,
        )

    def test_receipt_only_views_and_cancels_its_registration_once(self):
        email = "new-student@mergington.edu"
        signup = app_module.signup_for_activity("Chess Club", email)
        credentials = self.credentials(signup["receipt"])

        self.assertEqual(
            app_module.get_registration("Chess Club", credentials),
            {"activity": "Chess Club", "email": email},
        )

        with self.assertRaises(HTTPException) as error:
            app_module.unregister_from_activity("Art Club", credentials)
        self.assertEqual(error.exception.status_code, 401)
        self.assertIn(email, app_module.activities["Chess Club"]["participants"])

        result = app_module.unregister_from_activity("Chess Club", credentials)
        self.assertIn(email, result["message"])
        self.assertNotIn(email, app_module.activities["Chess Club"]["participants"])

        with self.assertRaises(HTTPException) as error:
            app_module.unregister_from_activity("Chess Club", credentials)
        self.assertEqual(error.exception.status_code, 401)


if __name__ == "__main__":
    unittest.main()

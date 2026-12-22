package fit.aquazero.app.feature.coach

import fit.aquazero.app.core.ui.CoachRoster
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class CoachRosterTest {

    @Test
    fun `new fighters resolve as free coaches and Akin remains the default`() {
        assertEquals("akin", CoachRoster.default().id)
        for (id in listOf("rhys", "bjorn", "leon", "jisu")) {
            val coach = CoachRoster.resolve(id)
            assertEquals(id, coach.id)
            assertTrue(coach.isFree)
        }
    }
}

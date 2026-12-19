from .schemas import TransportationProblem


def north_west_corner(
    problem: TransportationProblem,
) -> dict:
    """
    Find an initial basic feasible solution using
    the North-West Corner Method.

    The input problem must be balanced.
    """

    if not problem.is_balanced:
        raise ValueError("Transportation problem must be balanced before solving.")

    supply = problem.supply.copy()
    demand = problem.demand.copy()
    costs = problem.costs

    number_of_sources = len(supply)
    number_of_destinations = len(demand)

    # Initialize the allocation matrix with zeros.
    allocations = [
        [0.0 for _ in range(number_of_destinations)] for _ in range(number_of_sources)
    ]

    # Store allocated cells.
    basic_variables = []

    # Store each allocation step for the frontend.
    steps = []

    i = 0
    j = 0
    step_number = 1

    while i < number_of_sources and j < number_of_destinations:

        # Allocate the maximum possible quantity.
        quantity = min(supply[i], demand[j])

        allocations[i][j] = quantity

        basic_variables.append(
            {
                "source": i,
                "destination": j,
                "quantity": quantity,
            }
        )

        # Update remaining supply and demand.
        supply[i] -= quantity
        demand[j] -= quantity

        steps.append(
            {
                "step": step_number,
                "source": i,
                "destination": j,
                "allocated_quantity": quantity,
                "remaining_supply": supply.copy(),
                "remaining_demand": demand.copy(),
            }
        )

        step_number += 1

        # Check which side has been exhausted.
        supply_exhausted = supply[i] == 0
        demand_exhausted = demand[j] == 0

        # Move to the next row and column if both are exhausted.
        if supply_exhausted and demand_exhausted:
            i += 1
            j += 1

        # Move DOWN if the current source is exhausted.
        elif supply_exhausted:
            i += 1

        # Move RIGHT if the current destination is satisfied.
        elif demand_exhausted:
            j += 1

    # Calculate the total transportation cost.
    total_cost = sum(
        allocations[i][j] * costs[i][j]
        for i in range(number_of_sources)
        for j in range(number_of_destinations)
    )

    expected_basic_variables = number_of_sources + number_of_destinations - 1

    return {
        "allocations": allocations,
        "total_cost": total_cost,
        "basic_variables": basic_variables,
        "number_of_basic_variables": len(basic_variables),
        "expected_basic_variables": expected_basic_variables,
        "is_degenerate": (len(basic_variables) < expected_basic_variables),
        "steps": steps,
    }
